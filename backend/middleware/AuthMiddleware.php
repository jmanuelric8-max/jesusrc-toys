<?php
namespace Middleware;

use Config\Database;
use Utils\Response;
use PDO;

class AuthMiddleware {
    public static function autenticar(): array {
        $headers = getallheaders();
        $authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? null;

        if (!$authHeader || !preg_match('/Bearer\s(\S+)/', $authHeader, $coincidencias)) {
            Response::error('Acceso denegado. Cabecera de autenticación no suministrada.', 401);
        }

        $token = $coincidencias[1];
        $db = Database::getConnection();

        // Validar que el token exista en sesiones_activas y obtener datos del usuario
        $query = "SELECT s.id AS sesion_id, s.token_acceso, s.tipo_dispositivo, 
                         u.id AS usuario_id, u.nombres, u.apellidos, u.email, u.rol_id, r.nombre AS rol_nombre, u.activo
                  FROM sesiones_activas s
                  INNER JOIN usuarios u ON s.usuario_id = u.id
                  INNER JOIN roles r ON u.rol_id = r.id
                  WHERE s.token_acceso = :token AND u.activo = 1
                  LIMIT 1";

        $stmt = $db->prepare($query);
        $stmt->execute([':token' => $token]);
        $usuario = $stmt->fetch();

        if (!$usuario) {
            Response::error('Sesión inválida, expirada o cerrada remotamente desde otro dispositivo.', 401);
        }

        // Actualizar último acceso de la sesión
        $updateQuery = "UPDATE sesiones_activas SET ultimo_acceso = NOW() WHERE id = :sesion_id";
        $updateStmt = $db->prepare($updateQuery);
        $updateStmt->execute([':sesion_id' => $usuario['sesion_id']]);

        return $usuario;
    }

    public static function autorizarRoles(array $rolesPermitidos, array $usuarioAutenticado): void {
        if (!in_array($usuarioAutenticado['rol_nombre'], $rolesPermitidos, true)) {
            Response::error('Acceso restringido: Su rol no posee autorizaciones para este recurso.', 403);
        }
    }
}