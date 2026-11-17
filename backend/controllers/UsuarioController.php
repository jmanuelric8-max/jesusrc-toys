<?php
namespace Controllers;

use Config\Database;
use Utils\Response;
use Middleware\AuthMiddleware;
use PDO;

class UsuarioController {

    // GET /api/usuarios
    public static function listar(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR'], $usuario);

        $db = Database::getConnection();
        $query = "SELECT u.id, u.rol_id, r.nombre AS rol_nombre, u.nombres, u.apellidos, 
                         u.email, u.telefono, u.activo, u.created_at,
                         (SELECT COUNT(*) FROM sesiones_activas s WHERE s.usuario_id = u.id) AS total_sesiones_activas
                  FROM usuarios u
                  INNER JOIN roles r ON u.rol_id = r.id
                  ORDER BY u.id ASC";

        $stmt = $db->query($query);
        $usuarios = $stmt->fetchAll();

        Response::exitoso($usuarios, 'Listado general de usuarios y colaboradores.');
    }

    // GET /api/usuarios/roles
    public static function listarRoles(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR'], $usuario);

        $db = Database::getConnection();
        $query = "SELECT id, nombre, descripcion FROM roles ORDER BY id ASC";
        $stmt = $db->query($query);
        $roles = $stmt->fetchAll();

        Response::exitoso($roles, 'Catálogo oficial de roles.');
    }

    // POST /api/usuarios
    public static function crear(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR'], $usuario);

        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];

        $rolId = (int)($cuerpo['rol_id'] ?? 0);
        $nombres = trim($cuerpo['nombres'] ?? '');
        $apellidos = trim($cuerpo['apellidos'] ?? '');
        $email = filter_var($cuerpo['email'] ?? '', FILTER_VALIDATE_EMAIL);
        $telefono = trim($cuerpo['telefono'] ?? '');
        $password = $cuerpo['password'] ?? '';

        if ($rolId <= 0 || empty($nombres) || empty($apellidos) || !$email || strlen($password) < 6) {
            Response::error('Todos los campos son obligatorios. La contraseña debe tener al menos 6 caracteres.', 422);
        }

        $db = Database::getConnection();

        // Validar unicidad de correo
        $checkStmt = $db->prepare("SELECT id FROM usuarios WHERE email = :email LIMIT 1");
        $checkStmt->execute([':email' => $email]);
        if ($checkStmt->fetch()) {
            Response::error('El correo electrónico ya se encuentra registrado por otro usuario.', 409);
        }

        $passwordHash = password_hash($password, PASSWORD_BCRYPT);

        $query = "INSERT INTO usuarios (rol_id, nombres, apellidos, email, telefono, password_hash, activo) 
                  VALUES (:rol_id, :nombres, :apellidos, :email, :telefono, :password_hash, 1)";
        
        $stmt = $db->prepare($query);
        $stmt->execute([
            ':rol_id'        => $rolId,
            ':nombres'       => $nombres,
            ':apellidos'     => $apellidos,
            ':email'         => $email,
            ':telefono'      => $telefono,
            ':password_hash' => $passwordHash
        ]);

        $nuevoId = (int)$db->lastInsertId();

        Response::exitoso([
            'id' => $nuevoId,
            'nombres' => $nombres,
            'apellidos' => $apellidos,
            'email' => $email
        ], 'Colaborador registrado exitosamente en el sistema.', 201);
    }

    // PUT /api/usuarios/cambiar-estado
    public static function cambiarEstado(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR'], $usuario);

        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];
        $usuarioId = (int)($cuerpo['usuario_id'] ?? 0);
        $nuevoEstado = isset($cuerpo['activo']) ? (int)$cuerpo['activo'] : null;

        if ($usuarioId <= 0 || !in_array($nuevoEstado, [0, 1], true)) {
            Response::error('Parámetros incorrectos para la actualización de estado.', 422);
        }

        // Evitar que el administrador principal se desactive a sí mismo
        if ($usuarioId === (int)$usuario['usuario_id']) {
            Response::error('No puede suspender su propia cuenta de administrador.', 400);
        }

        $db = Database::getConnection();
        
        // Si se desactiva el usuario, expulsar automáticamente todas sus sesiones activas
        if ($nuevoEstado === 0) {
            $delSessions = $db->prepare("DELETE FROM sesiones_activas WHERE usuario_id = :uid");
            $delSessions->execute([':uid' => $usuarioId]);
        }

        $query = "UPDATE usuarios SET activo = :activo WHERE id = :id";
        $stmt = $db->prepare($query);
        $stmt->execute([
            ':activo' => $nuevoEstado,
            ':id'     => $usuarioId
        ]);

        Response::exitoso([
            'usuario_id' => $usuarioId,
            'activo' => $nuevoEstado
        ], 'Estado del colaborador actualizado correctamente.');
    }
}