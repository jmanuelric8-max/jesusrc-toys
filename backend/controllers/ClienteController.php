<?php
namespace Controllers;

use Config\Database;
use Utils\Response;
use Middleware\AuthMiddleware;
use PDO;

class ClienteController {

    // GET /api/clientes (Directorio de Miembros Club)
    public static function listar(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR', 'CAJERO'], $usuario);

        $db = Database::getConnection();
        $query = "SELECT c.id AS cliente_id, c.usuario_id, c.tipo_documento, c.numero_documento, 
                         c.puntos_club, c.nivel_fidelidad, c.direccion_habitual, c.created_at,
                         u.nombres, u.apellidos, u.email, u.telefono, u.activo, u.foto_perfil,
                         (SELECT COUNT(*) FROM pedidos_ventas pv WHERE pv.cliente_id = c.id AND pv.estado_pedido != 'ANULADO') AS total_compras,
                         COALESCE((SELECT SUM(pv.total_pagar) FROM pedidos_ventas pv WHERE pv.cliente_id = c.id AND pv.estado_pedido != 'ANULADO'), 0.00) AS total_gastado
                  FROM clientes c
                  INNER JOIN usuarios u ON c.usuario_id = u.id
                  ORDER BY c.puntos_club DESC";

        $stmt = $db->query($query);
        $clientes = $stmt->fetchAll();

        // Métricas generales del Club
        $totalPuntosCirculacion = array_sum(array_column($clientes, 'puntos_club'));
        $equivalenciaSoles = round($totalPuntosCirculacion * 0.05, 2);

        Response::exitoso([
            'total_miembros'     => count($clientes),
            'puntos_circulacion' => $totalPuntosCirculacion,
            'equivalencia_soles' => $equivalenciaSoles,
            'clientes'           => $clientes
        ], 'Directorio oficial de clientes y miembros Club.');
    }

    // GET /api/clientes/buscar-documento?doc=72345678
    public static function buscarPorDocumento(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR', 'CAJERO'], $usuario);

        $doc = trim($_GET['doc'] ?? '');
        if (empty($doc)) {
            Response::error('Debe indicar un número de documento de identidad.', 422);
        }

        $db = Database::getConnection();
        $query = "SELECT c.id, c.tipo_documento, c.numero_documento, c.puntos_club, c.nivel_fidelidad,
                         c.direccion_habitual, c.latitud_habitual, c.longitud_habitual,
                         u.nombres, u.apellidos, u.email, u.telefono
                  FROM clientes c
                  INNER JOIN usuarios u ON c.usuario_id = u.id
                  WHERE c.numero_documento = :doc AND u.activo = 1
                  LIMIT 1";

        $stmt = $db->prepare($query);
        $stmt->execute([':doc' => $doc]);
        $cliente = $stmt->fetch();

        if (!$cliente) {
            Response::error('Cliente no registrado en el sistema comercial.', 404);
        }

        Response::exitoso($cliente, 'Cliente identificado para facturación.');
    }

    // PUT /api/clientes/ajustar-puntos (Bonificación o Ajuste Manual de Puntos Club)
    public static function ajustarPuntos(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR'], $usuario);

        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];
        $clienteId = (int)($cuerpo['cliente_id'] ?? 0);
        $puntosDelta = (int)($cuerpo['puntos_delta'] ?? 0);
        $motivo = trim($cuerpo['motivo'] ?? 'Bonificación de fidelidad comercial');

        if ($clienteId <= 0 || $puntosDelta === 0) {
            Response::error('Identificador de cliente y cantidad de puntos válidos requeridos.', 422);
        }

        $db = Database::getConnection();

        // 1. Obtener puntos actuales
        $stmt = $db->prepare("SELECT puntos_club FROM clientes WHERE id = :id FOR UPDATE");
        $stmt->execute([':id' => $clienteId]);
        $puntosActuales = (int)$stmt->fetchColumn();

        $nuevosPuntos = max(0, $puntosActuales + $puntosDelta);

        // 2. Determinar nuevo nivel de fidelidad según saldo de puntos
        $nuevoNivel = match (true) {
            $nuevosPuntos >= 1000 => 'PLATINUM',
            $nuevosPuntos >= 500  => 'ORO',
            $nuevosPuntos >= 100  => 'PLATA',
            default               => 'ESTANDAR'
        };

        // 3. Actualizar puntos y nivel en MySQL
        $upStmt = $db->prepare("UPDATE clientes SET puntos_club = :pts, nivel_fidelidad = :niv WHERE id = :id");
        $upStmt->execute([
            ':pts' => $nuevosPuntos,
            ':niv' => $nuevoNivel,
            ':id'  => $clienteId
        ]);

        Response::exitoso([
            'cliente_id'      => $clienteId,
            'puntos_previos'  => $puntosActuales,
            'nuevos_puntos'   => $nuevosPuntos,
            'nivel_fidelidad' => $nuevoNivel,
            'motivo'          => $motivo
        ], "Puntos actualizados: {$nuevosPuntos} pts (Nivel: {$nuevoNivel}).");
    }
}