<?php
namespace Controllers;

use Config\Database;
use Utils\Response;
use Middleware\AuthMiddleware;
use PDO;

class InteraccionController {

    private static function liberarFkObsoletaChat(PDO $db): void {
        try {
            $dbName = $db->query("SELECT DATABASE()")->fetchColumn();
            $fkStmt = $db->prepare("SELECT CONSTRAINT_NAME 
                                    FROM information_schema.KEY_COLUMN_USAGE 
                                    WHERE TABLE_SCHEMA = :db 
                                      AND TABLE_NAME = 'chat_conversaciones' 
                                      AND COLUMN_NAME = 'cliente_id' 
                                      AND REFERENCED_TABLE_NAME = 'clientes'");
            $fkStmt->execute([':db' => $dbName]);
            foreach ($fkStmt->fetchAll(PDO::FETCH_COLUMN) as $fkName) {
                $db->exec("ALTER TABLE `chat_conversaciones` DROP FOREIGN KEY `{$fkName}`");
            }
        } catch (\Throwable $ignored) {}
    }

    private static function obtenerOCrearClienteId(PDO $db, int $usuarioId): int {
        $checkCliente = $db->prepare("SELECT id FROM clientes WHERE usuario_id = :uid LIMIT 1");
        $checkCliente->execute([':uid' => $usuarioId]);
        $cliente = $checkCliente->fetch();

        if ($cliente && $cliente['id']) {
            return (int)$cliente['id'];
        }

        $crearFicha = $db->prepare("INSERT INTO clientes (usuario_id, tipo_documento, numero_documento, puntos_club, nivel_fidelidad) 
                                    VALUES (:uid, 'DNI', CONCAT('USR-', LPAD(:uid2, 6, '0')), 0, 'ESTANDAR')");
        $crearFicha->execute([':uid' => $usuarioId, ':uid2' => $usuarioId]);
        return (int)$db->lastInsertId();
    }

    // ------------------------------------------------------------------------
    // M12: BOLSA DE COMPRAS PERSISTENTE OMNICANAL
    // ------------------------------------------------------------------------
    public static function obtenerBolsa(): void {
        $usuario = AuthMiddleware::autenticar();
        $db = Database::getConnection();

        $query = "SELECT b.id AS bolsa_id, b.cantidad, j.id AS juguete_id, j.nombre, 
                         j.marca, j.codigo_sku, j.precio_venta, j.precio_oferta, 
                         j.stock_actual, j.imagen_portada,
                         (COALESCE(j.precio_oferta, j.precio_venta) * b.cantidad) AS subtotal
                  FROM bolsa_compras b
                  INNER JOIN juguetes j ON b.juguete_id = j.id
                  WHERE b.usuario_id = :uid AND j.activo = 1";

        $stmt = $db->prepare($query);
        $stmt->execute([':uid' => $usuario['usuario_id']]);
        $items = $stmt->fetchAll();

        $totalBolsa = array_sum(array_column($items, 'subtotal'));

        Response::exitoso([
            'items' => $items,
            'total' => round($totalBolsa, 2)
        ], 'Bolsa de compras persistente sincronizada.');
    }

    public static function agregarBolsa(): void {
        $usuario = AuthMiddleware::autenticar();
        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];

        $jugueteId = (int)($cuerpo['juguete_id'] ?? 0);
        $cantidad  = (int)($cuerpo['cantidad'] ?? 1);
        $modo      = strtoupper(trim($cuerpo['modo'] ?? 'SUMAR'));
        $uid       = (int)$usuario['usuario_id'];

        $db = Database::getConnection();

        if ($modo === 'VACIAR') {
            $db->prepare("DELETE FROM bolsa_compras WHERE usuario_id = :uid")->execute([':uid' => $uid]);
            Response::exitoso(null, 'Bolsa vaciada en el servidor.');
        }

        if ($jugueteId <= 0) {
            Response::error('Identificador de producto requerido.', 422);
        }

        if ($modo === 'ELIMINAR' || $cantidad <= 0) {
            $db->prepare("DELETE FROM bolsa_compras WHERE usuario_id = :uid AND juguete_id = :jid")
               ->execute([':uid' => $uid, ':jid' => $jugueteId]);
            Response::exitoso(null, 'Producto removido de la bolsa.');
        }

        if ($modo === 'FIJAR') {
            $query = "INSERT INTO bolsa_compras (usuario_id, juguete_id, cantidad) 
                      VALUES (:uid, :jid, :cant)
                      ON DUPLICATE KEY UPDATE cantidad = :cant_up";
        } else {
            $query = "INSERT INTO bolsa_compras (usuario_id, juguete_id, cantidad) 
                      VALUES (:uid, :jid, :cant)
                      ON DUPLICATE KEY UPDATE cantidad = cantidad + :cant_up";
        }

        $stmt = $db->prepare($query);
        $stmt->execute([
            ':uid'     => $uid,
            ':jid'     => $jugueteId,
            ':cant'    => $cantidad,
            ':cant_up' => $cantidad
        ]);

        Response::exitoso(null, 'Bolsa de compras sincronizada.');
    }

    // ------------------------------------------------------------------------
    // M17: LISTA DE DESEOS Y DEMANDA PREDICTIVA
    // ------------------------------------------------------------------------
    public static function obtenerDeseos(): void {
        $usuario = AuthMiddleware::autenticar();
        $db = Database::getConnection();

        $clStmt = $db->prepare("SELECT id FROM clientes WHERE usuario_id = :uid LIMIT 1");
        $clStmt->execute([':uid' => (int)$usuario['usuario_id']]);
        $clienteId = $clStmt->fetchColumn();

        if (!$clienteId) {
            Response::exitoso([], 'Lista de deseos vacía.');
        }

        $query = "SELECT ld.id AS deseo_id, ld.created_at, j.id AS juguete_id, j.nombre, 
                         j.marca, j.codigo_sku, j.precio_venta, j.precio_oferta, 
                         j.stock_actual, j.stock_minimo, j.imagen_portada
                  FROM lista_deseos ld
                  INNER JOIN juguetes j ON ld.juguete_id = j.id
                  WHERE ld.cliente_id = :cid AND j.activo = 1
                  ORDER BY ld.id DESC";

        $stmt = $db->prepare($query);
        $stmt->execute([':cid' => (int)$clienteId]);
        $deseos = $stmt->fetchAll();

        Response::exitoso($deseos, 'Lista de deseos recuperada.');
    }

    public static function toggleDeseo(): void {
        $usuario = AuthMiddleware::autenticar();
        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];
        $jugueteId = (int)($cuerpo['juguete_id'] ?? 0);

        if ($jugueteId <= 0) {
            Response::error('Identificador de juguete no válido.', 422);
        }

        $db = Database::getConnection();
        $clienteId = self::obtenerOCrearClienteId($db, (int)$usuario['usuario_id']);

        $check = $db->prepare("SELECT id FROM lista_deseos WHERE cliente_id = :cid AND juguete_id = :jid");
        $check->execute([':cid' => $clienteId, ':jid' => $jugueteId]);

        if ($check->fetch()) {
            $db->prepare("DELETE FROM lista_deseos WHERE cliente_id = :cid AND juguete_id = :jid")->execute([':cid' => $clienteId, ':jid' => $jugueteId]);
            Response::exitoso(['en_lista' => false], 'Producto removido de tu lista de deseos.');
        } else {
            $db->prepare("INSERT INTO lista_deseos (cliente_id, juguete_id) VALUES (:cid, :jid)")->execute([':cid' => $clienteId, ':jid' => $jugueteId]);
            Response::exitoso(['en_lista' => true], 'Producto guardado en tu lista de deseos.');
        }
    }

    public static function reporteDemandaPredictiva(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR'], $usuario);

        $db = Database::getConnection();
        $query = "SELECT j.id, j.nombre, j.marca, j.codigo_sku, j.stock_actual, j.stock_minimo, 
                         j.precio_venta, j.imagen_portada,
                         COUNT(ld.id) AS total_interesados,
                         (COUNT(ld.id) * j.precio_venta) AS potencial_ventas_estimado,
                         CASE 
                           WHEN COUNT(ld.id) >= j.stock_actual THEN 'CRITICO'
                           WHEN COUNT(ld.id) >= (j.stock_actual * 0.5) THEN 'MODERADO'
                           ELSE 'ESTABLE'
                         END AS semaforo_demanda
                  FROM juguetes j
                  LEFT JOIN lista_deseos ld ON j.id = ld.juguete_id
                  WHERE j.activo = 1
                  GROUP BY j.id
                  ORDER BY total_interesados DESC, j.stock_actual ASC";

        $stmt = $db->query($query);
        $analisis = $stmt->fetchAll();

        Response::exitoso($analisis, 'Análisis de demanda predictiva consolidado.');
    }

    // ------------------------------------------------------------------------
    // M19: RESEÑAS, CALIFICACIONES Y MODERACIÓN
    // ------------------------------------------------------------------------
    public static function listarResenas(): void {
        $jugueteId = (int)($_GET['juguete_id'] ?? 0);
        if ($jugueteId <= 0) {
            Response::error('Identificador de juguete obligatorio.', 422);
        }

        $db = Database::getConnection();
        $query = "SELECT r.id, r.calificacion, r.comentario, r.created_at,
                         CONCAT(u.nombres, ' ', u.apellidos, IF(ro.nombre = 'ADMINISTRADOR', ' (Administrador Oficial)', '')) AS cliente_nombre,
                         ro.nombre AS autor_rol
                  FROM resenas_productos r
                  INNER JOIN clientes c ON r.cliente_id = c.id
                  INNER JOIN usuarios u ON c.usuario_id = u.id
                  INNER JOIN roles ro ON u.rol_id = ro.id
                  WHERE r.juguete_id = :jid AND r.estado_aprobacion = 'APROBADO'
                  ORDER BY r.id DESC";

        $stmt = $db->prepare($query);
        $stmt->execute([':jid' => $jugueteId]);
        $resenas = $stmt->fetchAll();

        $promedio = count($resenas) > 0 
            ? round(array_sum(array_column($resenas, 'calificacion')) / count($resenas), 1)
            : 5.0;

        Response::exitoso([
            'promedio' => $promedio,
            'total_opiniones' => count($resenas),
            'resenas' => $resenas
        ], 'Reseñas comerciales verificadas.');
    }

    public static function listarTodasResenas(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR'], $usuario);

        $db = Database::getConnection();
        $query = "SELECT r.id, r.calificacion, r.comentario, r.estado_aprobacion, r.created_at,
                         j.id AS juguete_id, j.nombre AS juguete_nombre, j.marca, j.imagen_portada,
                         CONCAT(u.nombres, ' ', u.apellidos) AS cliente_nombre,
                         c.numero_documento AS cliente_documento,
                         ro.nombre AS autor_rol
                  FROM resenas_productos r
                  INNER JOIN juguetes j ON r.juguete_id = j.id
                  INNER JOIN clientes c ON r.cliente_id = c.id
                  INNER JOIN usuarios u ON c.usuario_id = u.id
                  INNER JOIN roles ro ON u.rol_id = ro.id
                  ORDER BY r.id DESC";

        $stmt = $db->query($query);
        $resenas = $stmt->fetchAll();

        $totalAprobadas = count(array_filter($resenas, fn($r) => $r['estado_aprobacion'] === 'APROBADO'));
        $promedioGeneral = count($resenas) > 0 
            ? round(array_sum(array_column($resenas, 'calificacion')) / count($resenas), 1) 
            : 5.0;

        Response::exitoso([
            'total_resenas'     => count($resenas),
            'total_aprobadas'   => $totalAprobadas,
            'promedio_general'  => $promedioGeneral,
            'resenas'           => $resenas
        ], 'Bandeja general de auditoría y moderación de reseñas.');
    }

    public static function moderarResena(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR'], $usuario);

        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];
        $resenaId = (int)($cuerpo['resena_id'] ?? 0);
        $nuevoEstado = strtoupper(trim($cuerpo['nuevo_estado'] ?? ''));

        if ($resenaId <= 0 || !in_array($nuevoEstado, ['APROBADO', 'PENDIENTE', 'RECHAZADO'], true)) {
            Response::error('Identificador y estado de moderación válidos requeridos.', 422);
        }

        $db = Database::getConnection();
        $stmt = $db->prepare("UPDATE resenas_productos SET estado_aprobacion = :est WHERE id = :id");
        $stmt->execute([':est' => $nuevoEstado, ':id' => $resenaId]);

        Response::exitoso(['resena_id' => $resenaId, 'estado' => $nuevoEstado], 'Estado de moderación actualizado.');
    }

    public static function eliminarResena(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR'], $usuario);

        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];
        $resenaId = (int)($cuerpo['resena_id'] ?? 0);

        if ($resenaId <= 0) {
            Response::error('Identificador de reseña obligatorio.', 422);
        }

        $db = Database::getConnection();
        $stmt = $db->prepare("DELETE FROM resenas_productos WHERE id = :id");
        $stmt->execute([':id' => $resenaId]);

        Response::exitoso(['resena_id' => $resenaId], 'Reseña eliminada permanentemente del sistema.');
    }

    public static function crearResena(): void {
        $usuario = AuthMiddleware::autenticar();
        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];

        $jugueteId    = (int)($cuerpo['juguete_id'] ?? 0);
        $calificacion = (int)($cuerpo['calificacion'] ?? 5);
        $comentario   = trim($cuerpo['comentario'] ?? '');

        if ($jugueteId <= 0 || $calificacion < 1 || $calificacion > 5 || empty($comentario)) {
            Response::error('Calificación válida (1 a 5) y comentario son obligatorios.', 422);
        }

        $db = Database::getConnection();
        $clienteId = self::obtenerOCrearClienteId($db, (int)$usuario['usuario_id']);

        $query = "INSERT INTO resenas_productos (juguete_id, cliente_id, calificacion, comentario, estado_aprobacion) 
                  VALUES (:jid, :cid, :cal, :com, 'APROBADO')";
        $stmt = $db->prepare($query);
        $stmt->execute([
            ':jid' => $jugueteId,
            ':cid' => $clienteId,
            ':cal' => $calificacion,
            ':com' => $comentario
        ]);

        Response::exitoso(null, 'Reseña registrada con autoría verificada.', 201);
    }

    // ------------------------------------------------------------------------
    // M20: CHAT 1 A 1 CON CONTADOR DE NO LEÍDOS Y MARCADO DE LECTURA
    // ------------------------------------------------------------------------
    public static function contarNoLeidos(): void {
        $usuario = AuthMiddleware::autenticar();
        $db = Database::getConnection();
        $uid = (int)$usuario['usuario_id'];

        $query = "SELECT COUNT(cm.id) AS total_no_leidos
                  FROM chat_mensajes cm
                  INNER JOIN chat_conversaciones c ON cm.conversacion_id = c.id
                  WHERE (c.cliente_id = :u1 OR c.usuario_destino_id = :u2)
                    AND cm.remitente_id != :u3
                    AND cm.leido = 0";

        $stmt = $db->prepare($query);
        $stmt->execute([':u1' => $uid, ':u2' => $uid, ':u3' => $uid]);
        $total = (int)($stmt->fetchColumn() ?: 0);

        Response::exitoso(['total_no_leidos' => $total], 'Conteo de mensajes sin leer.');
    }

    public static function listarConversaciones(): void {
        $usuario = AuthMiddleware::autenticar();
        $db = Database::getConnection();

        $miUsuarioId = (int)$usuario['usuario_id'];
        $miRol = $usuario['rol_nombre'];

        if ($miRol !== 'ADMINISTRADOR' && $miUsuarioId !== 1) {
            $checkChatTienda = $db->prepare("SELECT id FROM chat_conversaciones 
                                            WHERE (cliente_id = :u1 AND usuario_destino_id = 1) 
                                               OR (cliente_id = 1 AND usuario_destino_id = :u2) 
                                            LIMIT 1");
            $checkChatTienda->execute([':u1' => $miUsuarioId, ':u2' => $miUsuarioId]);
            $convTienda = $checkChatTienda->fetch();

            if (!$convTienda) {
                $crearSql = "INSERT INTO chat_conversaciones (cliente_id, usuario_destino_id, asunto, estado) 
                             VALUES (:uid, 1, 'Atención al Cliente Jesús RC', 'ABIERTO')";
                try {
                    $crearConv = $db->prepare($crearSql);
                    $crearConv->execute([':uid' => $miUsuarioId]);
                } catch (\PDOException $e) {
                    if ($e->getCode() === '23000') {
                        self::liberarFkObsoletaChat($db);
                        $crearConv = $db->prepare($crearSql);
                        $crearConv->execute([':uid' => $miUsuarioId]);
                    } else {
                        Response::error('Error creando chat de bienvenida: ' . $e->getMessage(), 500);
                    }
                }

                $nuevaConvId = (int)$db->lastInsertId();
                $nombreCli = trim($usuario['nombres'] ?? 'Estimado cliente');

                $db->prepare("INSERT INTO chat_mensajes (conversacion_id, remitente_tipo, remitente_id, mensaje, leido) 
                             VALUES (:cid, 'COLABORADOR', 1, :msg, 0)")->execute([
                    ':cid' => $nuevaConvId,
                    ':msg' => "¡Hola {$nombreCli}! Bienvenido a Jesús RC Toys. ¿En qué juguete o pedido podemos ayudarte hoy?"
                ]);
            }
        }

        $query = "SELECT c.id AS conversacion_id, c.asunto, c.estado, c.updated_at,
                         IF(c.cliente_id = :uid1, c.usuario_destino_id, c.cliente_id) AS otro_usuario_id,
                         u_otro.nombres AS contacto_nombres,
                         u_otro.apellidos AS contacto_apellidos,
                         u_otro.foto_perfil AS contacto_foto,
                         r.nombre AS contacto_rol,
                         COALESCE(cl.nivel_fidelidad, 'CLUB') AS contacto_nivel,
                         (SELECT cm.mensaje FROM chat_mensajes cm WHERE cm.conversacion_id = c.id ORDER BY cm.id DESC LIMIT 1) AS ultimo_mensaje,
                         (SELECT cm.created_at FROM chat_mensajes cm WHERE cm.conversacion_id = c.id ORDER BY cm.id DESC LIMIT 1) AS ultima_hora,
                         (SELECT COUNT(cm.id) FROM chat_mensajes cm WHERE cm.conversacion_id = c.id AND cm.remitente_id != :uid2 AND cm.leido = 0) AS no_leidos
                  FROM chat_conversaciones c
                  INNER JOIN usuarios u_otro ON u_otro.id = IF(c.cliente_id = :uid3, c.usuario_destino_id, c.cliente_id)
                  INNER JOIN roles r ON u_otro.rol_id = r.id
                  LEFT JOIN clientes cl ON u_otro.id = cl.usuario_id
                  WHERE (c.cliente_id = :cond_u1 OR c.usuario_destino_id = :cond_u2)
                  ORDER BY COALESCE((SELECT MAX(cm2.created_at) FROM chat_mensajes cm2 WHERE cm2.conversacion_id = c.id), c.updated_at) DESC";

        $stmt = $db->prepare($query);
        $stmt->execute([
            ':uid1'    => $miUsuarioId,
            ':uid2'    => $miUsuarioId,
            ':uid3'    => $miUsuarioId,
            ':cond_u1' => $miUsuarioId,
            ':cond_u2' => $miUsuarioId
        ]);
        $conversaciones = $stmt->fetchAll();

        Response::exitoso($conversaciones, 'Listado de chats privados.');
    }

    public static function listarContactos(): void {
        $usuario = AuthMiddleware::autenticar();
        $db = Database::getConnection();
        $miUsuarioId = (int)$usuario['usuario_id'];

        $query = "SELECT u.id AS usuario_id, u.nombres, u.apellidos, u.email, u.foto_perfil,
                         r.nombre AS rol_nombre,
                         COALESCE(cl.nivel_fidelidad, 'CLUB') AS nivel_fidelidad
                  FROM usuarios u
                  INNER JOIN roles r ON u.rol_id = r.id
                  LEFT JOIN clientes cl ON u.id = cl.usuario_id
                  WHERE u.activo = 1 AND u.id != :uid
                  ORDER BY (r.nombre = 'ADMINISTRADOR') DESC, u.nombres ASC";

        $stmt = $db->prepare($query);
        $stmt->execute([':uid' => $miUsuarioId]);
        $contactos = $stmt->fetchAll();

        Response::exitoso($contactos, 'Directorio de contactos para chat.');
    }

    public static function iniciarConversacion(): void {
        $usuario = AuthMiddleware::autenticar();
        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];
        $destinatarioId = (int)($cuerpo['destinatario_id'] ?? 1);
        $miUsuarioId = (int)$usuario['usuario_id'];

        if ($destinatarioId <= 0 || $destinatarioId === $miUsuarioId) {
            Response::error('Destinatario no válido para iniciar chat.', 422);
        }

        $db = Database::getConnection();

        $check = $db->prepare("SELECT id FROM chat_conversaciones 
                               WHERE (cliente_id = :u1 AND usuario_destino_id = :u2)
                                  OR (cliente_id = :u3 AND usuario_destino_id = :u4)
                               LIMIT 1");
        $check->execute([
            ':u1' => $miUsuarioId, ':u2' => $destinatarioId,
            ':u3' => $destinatarioId, ':u4' => $miUsuarioId
        ]);
        $convExistente = $check->fetch();

        if ($convExistente) {
            Response::exitoso(['conversacion_id' => (int)$convExistente['id']], 'Conversación recuperada.');
            return;
        }

        $destStmt = $db->prepare("SELECT nombres, apellidos FROM usuarios WHERE id = :id AND activo = 1 LIMIT 1");
        $destStmt->execute([':id' => $destinatarioId]);
        $dest = $destStmt->fetch();
        if (!$dest) {
            Response::error('El usuario destinatario no existe o está inactivo.', 404);
        }

        $nombreDest = $dest['nombres'] . ' ' . $dest['apellidos'];
        $asunto = "Chat con {$nombreDest}";

        $insSql = "INSERT INTO chat_conversaciones (cliente_id, usuario_destino_id, asunto, estado) 
                   VALUES (:u1, :u2, :asunto, 'ABIERTO')";

        try {
            $ins = $db->prepare($insSql);
            $ins->execute([':u1' => $miUsuarioId, ':u2' => $destinatarioId, ':asunto' => $asunto]);
        } catch (\PDOException $e) {
            if ($e->getCode() === '23000') {
                self::liberarFkObsoletaChat($db);
                try {
                    $ins = $db->prepare($insSql);
                    $ins->execute([':u1' => $miUsuarioId, ':u2' => $destinatarioId, ':asunto' => $asunto]);
                } catch (\Throwable $retryEx) {
                    Response::error('Error de restricción en chat_conversaciones: ' . $retryEx->getMessage(), 500);
                }
            } else {
                Response::error('Error al iniciar conversación: ' . $e->getMessage(), 500);
            }
        }

        Response::exitoso(['conversacion_id' => (int)$db->lastInsertId()], 'Chat privado iniciado con éxito.', 201);
    }

    public static function obtenerMensajes(): void {
        $usuario = AuthMiddleware::autenticar();
        $convId = (int)($_GET['conversacion_id'] ?? 0);

        if ($convId <= 0) {
            Response::error('Identificador de conversación no válido.', 422);
        }

        $db = Database::getConnection();

        $convStmt = $db->prepare("SELECT cliente_id, usuario_destino_id FROM chat_conversaciones WHERE id = :cid LIMIT 1");
        $convStmt->execute([':cid' => $convId]);
        $conv = $convStmt->fetch();

        if (!$conv) {
            Response::error('La conversación solicitada no existe.', 404);
        }

        $miUsuarioId = (int)$usuario['usuario_id'];
        $esParticipante = ($usuario['rol_nombre'] === 'ADMINISTRADOR')
            || ((int)$conv['cliente_id'] === $miUsuarioId)
            || ((int)$conv['usuario_destino_id'] === $miUsuarioId);

        if (!$esParticipante) {
            Response::error('Acceso denegado: No participas en esta conversación privada.', 403);
        }

        // Marcar como leídos los mensajes enviados por el otro contacto
        $db->prepare("UPDATE chat_mensajes SET leido = 1 WHERE conversacion_id = :cid AND remitente_id != :uid AND leido = 0")
           ->execute([':cid' => $convId, ':uid' => $miUsuarioId]);

        $query = "SELECT cm.id, cm.conversacion_id, cm.remitente_tipo, cm.remitente_id, 
                         cm.mensaje, cm.leido, cm.created_at,
                         COALESCE(CONCAT(u.nombres, ' ', u.apellidos), 'Miembro Club') AS remitente_nombre,
                         u.foto_perfil,
                         r.nombre AS remitente_rol,
                         COALESCE(c.nivel_fidelidad, 'CLUB') AS nivel_fidelidad
                  FROM chat_mensajes cm
                  LEFT JOIN usuarios u ON cm.remitente_id = u.id
                  LEFT JOIN roles r ON u.rol_id = r.id
                  LEFT JOIN clientes c ON u.id = c.usuario_id
                  WHERE cm.conversacion_id = :cid
                  ORDER BY cm.id ASC";

        $stmt = $db->prepare($query);
        $stmt->execute([':cid' => $convId]);
        $mensajes = $stmt->fetchAll();

        Response::exitoso($mensajes, 'Bandeja de mensajes sincronizada.');
    }

    public static function enviarMensaje(): void {
        $usuario = AuthMiddleware::autenticar();
        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];
        $convId  = (int)($cuerpo['conversacion_id'] ?? 0);
        $mensaje = trim($cuerpo['mensaje'] ?? '');

        if ($convId <= 0 || empty($mensaje)) {
            Response::error('El contenido del mensaje y la conversación son obligatorios.', 422);
        }

        $db = Database::getConnection();

        $convStmt = $db->prepare("SELECT cliente_id, usuario_destino_id FROM chat_conversaciones WHERE id = :cid LIMIT 1");
        $convStmt->execute([':cid' => $convId]);
        $conv = $convStmt->fetch();

        if (!$conv) {
            Response::error('La conversación indicada no existe.', 404);
        }

        $remitenteId = (int)$usuario['usuario_id'];
        $esParticipante = ($usuario['rol_nombre'] === 'ADMINISTRADOR')
            || ((int)$conv['cliente_id'] === $remitenteId)
            || ((int)$conv['usuario_destino_id'] === $remitenteId);

        if (!$esParticipante) {
            Response::error('Acceso denegado: No puedes enviar mensajes en esta conversación.', 403);
        }

        $remitenteTipo = ($usuario['rol_nombre'] === 'CLIENTE') ? 'CLIENTE' : 'COLABORADOR';

        $query = "INSERT INTO chat_mensajes (conversacion_id, remitente_tipo, remitente_id, mensaje, leido) 
                  VALUES (:cid, :tipo, :uid, :msg, 0)";
        
        $stmt = $db->prepare($query);
        $stmt->execute([
            ':cid'  => $convId,
            ':tipo' => $remitenteTipo,
            ':uid'  => $remitenteId,
            ':msg'  => $mensaje
        ]);

        Response::exitoso([
            'mensaje_id' => (int)$db->lastInsertId(),
            'conversacion_id' => $convId,
            'remitente_tipo' => $remitenteTipo,
            'created_at' => date('Y-m-d H:i:s')
        ], 'Mensaje despachado y sincronizado.');
    }
}