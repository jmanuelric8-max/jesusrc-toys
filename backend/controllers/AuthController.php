<?php
namespace Controllers;

use Config\Database;
use Utils\Response;
use Middleware\AuthMiddleware;
use PDO;

class AuthController {
    
    // POST /api/auth/login
    public static function login(): void {
        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];
        
        $email = filter_var($cuerpo['email'] ?? '', FILTER_VALIDATE_EMAIL);
        $password = $cuerpo['password'] ?? '';
        $tipoDispositivo = strtoupper($cuerpo['tipo_dispositivo'] ?? 'WEB');
        $nombreDispositivo = trim($cuerpo['nombre_dispositivo'] ?? 'Navegador Web');

        if (!$email || empty($password)) {
            Response::error('Debe suministrar un correo electrónico válido y su contraseña.', 422);
        }

        if (!in_array($tipoDispositivo, ['WEB', 'ANDROID'], true)) {
            $tipoDispositivo = 'WEB';
        }

        $db = Database::getConnection();

        $query = "SELECT u.id, u.rol_id, u.nombres, u.apellidos, u.email, u.telefono, u.foto_perfil,
                         u.password_hash, u.activo, r.nombre AS rol_nombre, c.id AS cliente_id,
                         COALESCE(c.puntos_club, 150) AS puntos_club, 
                         COALESCE(c.nivel_fidelidad, 'PLATINUM') AS nivel_fidelidad,
                         c.direccion_habitual
                  FROM usuarios u
                  INNER JOIN roles r ON u.rol_id = r.id
                  LEFT JOIN clientes c ON u.id = c.usuario_id
                  WHERE u.email = :email
                  LIMIT 1";

        $stmt = $db->prepare($query);
        $stmt->execute([':email' => $email]);
        $usuario = $stmt->fetch();

        if (!$usuario || !password_verify($password, $usuario['password_hash'])) {
            Response::error('Credenciales de acceso incorrectas. Verifique su correo o contraseña.', 401);
        }

        if ((int)$usuario['activo'] !== 1) {
            Response::error('Su cuenta se encuentra inactiva. Contacte a la gerencia de sistemas.', 403);
        }

        $token = bin2hex(random_bytes(32));
        $ip = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';

        $insertQuery = "INSERT INTO sesiones_activas (usuario_id, token_acceso, tipo_dispositivo, nombre_dispositivo, direccion_ip) 
                        VALUES (:usuario_id, :token, :tipo, :dispositivo, :ip)";
        
        $insertStmt = $db->prepare($insertQuery);
        $insertStmt->execute([
            ':usuario_id'   => $usuario['id'],
            ':token'        => $token,
            ':tipo'         => $tipoDispositivo,
            ':dispositivo'  => $nombreDispositivo,
            ':ip'           => $ip
        ]);

        $idSesion = $db->lastInsertId();
        unset($usuario['password_hash']);

        Response::exitoso([
            'token'           => $token,
            'id_sesion'       => (int)$idSesion,
            'usuario'         => $usuario,
            'fecha_conexion'  => date('Y-m-d H:i:s')
        ], 'Autenticación exitosa. Bienvenido a Jesús RC Toys.');
    }

    // POST /api/auth/registro-cliente
    public static function registroCliente(): void {
        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];

        $nombres   = trim($cuerpo['nombres'] ?? '');
        $apellidos = trim($cuerpo['apellidos'] ?? '');
        $dni       = trim($cuerpo['numero_documento'] ?? '');
        $telefono  = trim($cuerpo['telefono'] ?? '');
        $email     = filter_var($cuerpo['email'] ?? '', FILTER_VALIDATE_EMAIL);
        $password  = $cuerpo['password'] ?? '';
        $foto      = !empty($cuerpo['foto_perfil']) ? trim($cuerpo['foto_perfil']) : null;

        if (empty($nombres) || empty($apellidos) || !$email || strlen($password) < 6) {
            Response::error('Complete todos los campos obligatorios. La contraseña debe tener al menos 6 caracteres.', 422);
        }

        if (!preg_match('/^[0-9]{8}$/', $dni)) {
            Response::error('El DNI debe contener exactamente 8 dígitos numéricos válidos en el Perú.', 422);
        }

        $db = Database::getConnection();

        $checkMail = $db->prepare("SELECT id FROM usuarios WHERE email = :email LIMIT 1");
        $checkMail->execute([':email' => $email]);
        if ($checkMail->fetch()) {
            Response::error('El correo electrónico ya se encuentra registrado por otro usuario.', 409);
        }

        $checkDni = $db->prepare("SELECT id FROM clientes WHERE numero_documento = :dni LIMIT 1");
        $checkDni->execute([':dni' => $dni]);
        if ($checkDni->fetch()) {
            Response::error('El DNI ingresado ya se encuentra registrado en el programa Club.', 409);
        }

        try {
            $db->beginTransaction();

            $passwordHash = password_hash($password, PASSWORD_BCRYPT);

            $uSql = "INSERT INTO usuarios (rol_id, nombres, apellidos, email, telefono, foto_perfil, password_hash, activo) 
                     VALUES (4, :nom, :ape, :email, :tel, :foto, :pass, 1)";
            $uStmt = $db->prepare($uSql);
            $uStmt->execute([
                ':nom'   => $nombres,
                ':ape'   => $apellidos,
                ':email' => $email,
                ':tel'   => $telefono,
                ':foto'  => $foto,
                ':pass'  => $passwordHash
            ]);
            $nuevoUsuarioId = (int)$db->lastInsertId();

            $cSql = "INSERT INTO clientes (usuario_id, tipo_documento, numero_documento, puntos_club, nivel_fidelidad) 
                     VALUES (:uid, 'DNI', :dni, 50, 'ESTANDAR')";
            $cStmt = $db->prepare($cSql);
            $cStmt->execute([
                ':uid' => $nuevoUsuarioId,
                ':dni' => $dni
            ]);
            $nuevoClienteId = (int)$db->lastInsertId();

            $token = bin2hex(random_bytes(32));
            $sSql = "INSERT INTO sesiones_activas (usuario_id, token_acceso, tipo_dispositivo, nombre_dispositivo, direccion_ip) 
                     VALUES (:uid, :token, 'ANDROID', 'Dispositivo Móvil Android', :ip)";
            $sStmt = $db->prepare($sSql);
            $sStmt->execute([
                ':uid'   => $nuevoUsuarioId,
                ':token' => $token,
                ':ip'    => $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1'
            ]);
            $nuevaSesionId = (int)$db->lastInsertId();

            $chatSql = "INSERT INTO chat_conversaciones (cliente_id, usuario_destino_id, asunto, estado) 
                        VALUES (:uid, 1, 'Atención al Cliente Jesús RC', 'ABIERTO')";
            $chatStmt = $db->prepare($chatSql);
            $chatStmt->execute([':uid' => $nuevoUsuarioId]);
            $nuevaConversacionId = (int)$db->lastInsertId();

            $msgSql = "INSERT INTO chat_mensajes (conversacion_id, remitente_tipo, remitente_id, mensaje, leido) 
                       VALUES (:cid, 'COLABORADOR', 1, :msg, 0)";
            $msgStmt = $db->prepare($msgSql);
            $msgStmt->execute([
                ':cid' => $nuevaConversacionId,
                ':msg' => "¡Hola {$nombres}! Te damos la bienvenida a Jesús RC Toys. ¿En qué juguete o pedido podemos ayudarte hoy?"
            ]);

            $db->commit();

            Response::exitoso([
                'token' => $token,
                'id_sesion' => $nuevaSesionId,
                'usuario' => [
                    'id' => $nuevoUsuarioId,
                    'rol_id' => 4,
                    'rol_nombre' => 'CLIENTE',
                    'nombres' => $nombres,
                    'apellidos' => $apellidos,
                    'email' => $email,
                    'telefono' => $telefono,
                    'foto_perfil' => $foto,
                    'cliente_id' => $nuevoClienteId,
                    'puntos_club' => 50,
                    'nivel_fidelidad' => 'ESTANDAR',
                    'direccion_habitual' => null
                ]
            ], '¡Registro exitoso! Bienvenido al Club Jesús RC Toys. Has recibido 50 Puntos de regalo.', 201);

        } catch (\Throwable $e) {
            $db->rollBack();
            Response::error('Error crítico al procesar registro: ' . $e->getMessage(), 500);
        }
    }

    // GET /api/auth/perfil
    public static function perfil(): void {
        $usuario = AuthMiddleware::autenticar();
        $db = Database::getConnection();

        $query = "SELECT u.id, u.rol_id, u.nombres, u.apellidos, u.email, u.telefono, u.foto_perfil,
                         r.nombre AS rol_nombre, c.id AS cliente_id, 
                         COALESCE(c.puntos_club, 150) AS puntos_club, 
                         COALESCE(c.nivel_fidelidad, 'PLATINUM') AS nivel_fidelidad,
                         c.tipo_documento, c.numero_documento, c.direccion_habitual
                  FROM usuarios u
                  INNER JOIN roles r ON u.rol_id = r.id
                  LEFT JOIN clientes c ON u.id = c.usuario_id
                  WHERE u.id = :uid LIMIT 1";

        $stmt = $db->prepare($query);
        $stmt->execute([':uid' => $usuario['usuario_id']]);
        $perfil = $stmt->fetch();

        Response::exitoso($perfil, 'Perfil de usuario obtenido con éxito.');
    }

    // PUT /api/auth/perfil
    public static function actualizarPerfil(): void {
        $usuario = AuthMiddleware::autenticar();
        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];

        $nombres   = trim($cuerpo['nombres'] ?? '');
        $apellidos = trim($cuerpo['apellidos'] ?? '');
        $telefono  = trim($cuerpo['telefono'] ?? '');
        $email     = filter_var($cuerpo['email'] ?? '', FILTER_VALIDATE_EMAIL);
        $foto      = !empty($cuerpo['foto_perfil']) ? trim($cuerpo['foto_perfil']) : null;
        $nuevaClave = $cuerpo['nueva_password'] ?? '';
        $claveActual = $cuerpo['password_actual'] ?? '';

        if (empty($nombres) || empty($apellidos) || !$email) {
            Response::error('Nombres, apellidos y correo electrónico son obligatorios.', 422);
        }

        $db = Database::getConnection();

        $checkMail = $db->prepare("SELECT id FROM usuarios WHERE email = :email AND id != :uid LIMIT 1");
        $checkMail->execute([':email' => $email, ':uid' => $usuario['usuario_id']]);
        if ($checkMail->fetch()) {
            Response::error('El correo electrónico ya se encuentra en uso por otra cuenta.', 409);
        }

        $sqlPass = "";
        $paramsPass = [];

        if (!empty($nuevaClave)) {
            if (strlen($nuevaClave) < 6) {
                Response::error('La nueva contraseña debe tener un mínimo de 6 caracteres.', 422);
            }

            $passStmt = $db->prepare("SELECT password_hash FROM usuarios WHERE id = :uid LIMIT 1");
            $passStmt->execute([':uid' => $usuario['usuario_id']]);
            $hashActual = $passStmt->fetchColumn();

            if (!password_verify($claveActual, $hashActual)) {
                Response::error('La contraseña actual ingresada es incorrecta.', 400);
            }

            $sqlPass = ", password_hash = :new_pass";
            $paramsPass[':new_pass'] = password_hash($nuevaClave, PASSWORD_BCRYPT);
        }

        $query = "UPDATE usuarios 
                  SET nombres = :nom, apellidos = :ape, email = :email, telefono = :tel, foto_perfil = :foto {$sqlPass}
                  WHERE id = :uid";

        $stmt = $db->prepare($query);
        $params = array_merge([
            ':nom'   => $nombres,
            ':ape'   => $apellidos,
            ':email' => $email,
            ':tel'   => $telefono,
            ':foto'  => $foto,
            ':uid'   => $usuario['usuario_id']
        ], $paramsPass);

        $stmt->execute($params);

        // Si el usuario envió dirección habitual, actualizarla en su ficha de cliente
        if (array_key_exists('direccion_habitual', $cuerpo)) {
            $dirHabitual = !empty($cuerpo['direccion_habitual']) ? trim($cuerpo['direccion_habitual']) : null;
            $dirStmt = $db->prepare("UPDATE clientes SET direccion_habitual = :dir WHERE usuario_id = :uid");
            $dirStmt->execute([
                ':dir' => $dirHabitual,
                ':uid' => $usuario['usuario_id']
            ]);
        }

        $fullUserStmt = $db->prepare("SELECT u.id, u.rol_id, u.nombres, u.apellidos, u.email, u.telefono, u.foto_perfil,
                                             r.nombre AS rol_nombre, c.id AS cliente_id,
                                             COALESCE(c.puntos_club, 150) AS puntos_club,
                                             COALESCE(c.nivel_fidelidad, 'PLATINUM') AS nivel_fidelidad,
                                             c.direccion_habitual
                                      FROM usuarios u
                                      INNER JOIN roles r ON u.rol_id = r.id
                                      LEFT JOIN clientes c ON u.id = c.usuario_id
                                      WHERE u.id = :uid LIMIT 1");
        $fullUserStmt->execute([':uid' => $usuario['usuario_id']]);
        $usuarioActualizado = $fullUserStmt->fetch();

        Response::exitoso($usuarioActualizado, '¡Perfil de usuario actualizado exitosamente!');
    }

    // GET /api/auth/sesiones
    public static function listarSesiones(): void {
        $usuario = AuthMiddleware::autenticar();
        $db = Database::getConnection();

        $query = "SELECT id, tipo_dispositivo, nombre_dispositivo, direccion_ip, ultimo_acceso, creado_el,
                         (token_acceso = :token_actual) AS es_sesion_actual
                  FROM sesiones_activas
                  WHERE usuario_id = :usuario_id
                  ORDER BY creado_el DESC";

        $stmt = $db->prepare($query);
        $stmt->execute([
            ':usuario_id'    => $usuario['usuario_id'],
            ':token_actual'  => $usuario['token_acceso']
        ]);

        $sesiones = $stmt->fetchAll();
        Response::exitoso($sesiones, 'Listado de sesiones activas del usuario.');
    }

    // POST /api/auth/cerrar-sesion
    public static function cerrarSesion(): void {
        $usuario = AuthMiddleware::autenticar();
        $db = Database::getConnection();

        $query = "DELETE FROM sesiones_activas WHERE token_acceso = :token";
        $stmt = $db->prepare($query);
        $stmt->execute([':token' => $usuario['token_acceso']]);

        Response::exitoso(null, 'Sesión finalizada correctamente.');
    }

    // POST /api/auth/expulsar-sesion
    public static function expulsarSesion(): void {
        $usuario = AuthMiddleware::autenticar();
        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];
        $sesionId = (int)($cuerpo['sesion_id'] ?? 0);

        if ($sesionId <= 0) {
            Response::error('Identificador de sesión inválido.', 422);
        }

        $db = Database::getConnection();

        $query = "DELETE FROM sesiones_activas WHERE id = :sesion_id AND usuario_id = :usuario_id";
        $stmt = $db->prepare($query);
        $stmt->execute([
            ':sesion_id'   => $sesionId,
            ':usuario_id'  => $usuario['usuario_id']
        ]);

        if ($stmt->rowCount() === 0) {
            Response::error('La sesión especificada no existe o ya fue finalizada.', 404);
        }

        Response::exitoso(null, 'El dispositivo remoto fue desvinculado y expulsado exitosamente.');
    }

    // POST /api/auth/foto-perfil
    public static function subirFotoPerfil(): void {
        $usuario = AuthMiddleware::autenticar();

        if (!isset($_FILES['foto']) || $_FILES['foto']['error'] !== UPLOAD_ERR_OK) {
            Response::error('No se ha recibido ningún archivo de imagen válido.', 400);
        }

        $archivo = $_FILES['foto'];
        $tamanoMaximo = 5 * 1024 * 1024;

        if ($archivo['size'] > $tamanoMaximo) {
            Response::error('La imagen excede el límite máximo permitido de 5 MB.', 422);
        }

        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->file($archivo['tmp_name']);
        $formatosPermitidos = [
            'image/jpeg' => 'jpg',
            'image/png'  => 'png',
            'image/webp' => 'webp'
        ];

        if (!array_key_exists($mime, $formatosPermitidos)) {
            Response::error('Formato no permitido. Solo se aceptan imágenes JPG, PNG o WEBP.', 422);
        }

        $extension = $formatosPermitidos[$mime];
        $nombreArchivo = 'avatar_' . $usuario['usuario_id'] . '_' . time() . '.' . $extension;

        $carpetaDestino = dirname(__DIR__) . '/uploads/perfiles/';
        if (!is_dir($carpetaDestino)) {
            mkdir($carpetaDestino, 0777, true);
        }

        $rutaFisicaFinal = $carpetaDestino . $nombreArchivo;

        if (!move_uploaded_file($archivo['tmp_name'], $rutaFisicaFinal)) {
            Response::error('Ocurrió un error al guardar la imagen en el servidor.', 500);
        }

        $protocolo = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
        $host = $_SERVER['HTTP_HOST'] ?? 'joselewis11238.store';
        $urlFoto = "{$protocolo}://{$host}/backend/uploads/perfiles/{$nombreArchivo}";

        $db = Database::getConnection();
        $stmt = $db->prepare("UPDATE usuarios SET foto_perfil = :foto WHERE id = :uid");
        $stmt->execute([
            ':foto' => $urlFoto,
            ':uid'  => $usuario['usuario_id']
        ]);

        Response::exitoso([
            'foto_url' => $urlFoto
        ], '¡Foto de perfil subida y actualizada con éxito!');
    }
}