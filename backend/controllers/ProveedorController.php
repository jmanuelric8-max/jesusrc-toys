<?php
namespace Controllers;

use Config\Database;
use Utils\Response;
use Middleware\AuthMiddleware;
use PDO;

class ProveedorController {

    // GET /api/proveedores
    public static function listar(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR', 'ALMACENERO'], $usuario);

        $db = Database::getConnection();
        $query = "SELECT id, ruc, razon_social, nombre_contacto, telefono, email, direccion, activo, created_at,
                         (SELECT COUNT(*) FROM compras c WHERE c.proveedor_id = p.id) AS total_compras_realizadas
                  FROM proveedores p
                  WHERE activo = 1
                  ORDER BY razon_social ASC";

        $stmt = $db->query($query);
        $proveedores = $stmt->fetchAll();

        Response::exitoso($proveedores, 'Directorio corporativo de proveedores.');
    }

    // POST /api/proveedores
    public static function crear(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR', 'ALMACENERO'], $usuario);

        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];

        $ruc = trim($cuerpo['ruc'] ?? '');
        $razonSocial = trim($cuerpo['razon_social'] ?? '');
        $nombreContacto = trim($cuerpo['nombre_contacto'] ?? '');
        $telefono = trim($cuerpo['telefono'] ?? '');
        $email = filter_var($cuerpo['email'] ?? '', FILTER_VALIDATE_EMAIL);
        $direccion = trim($cuerpo['direccion'] ?? '');

        // Validación estricta de RUC peruano (11 dígitos numéricos, empieza con 10, 15, 17 o 20)
        if (!preg_match('/^(10|15|17|20)[0-9]{9}$/', $ruc)) {
            Response::error('El RUC suministrado no es válido. Debe contener exactamente 11 dígitos numéricos e iniciar con 10, 15, 17 o 20.', 422);
        }

        if (empty($razonSocial) || empty($nombreContacto) || empty($telefono) || !$email || empty($direccion)) {
            Response::error('Todos los datos del proveedor corporativo son de carácter obligatorio.', 422);
        }

        $db = Database::getConnection();

        // Verificar que el RUC no esté duplicado
        $check = $db->prepare("SELECT id FROM proveedores WHERE ruc = :ruc LIMIT 1");
        $check->execute([':ruc' => $ruc]);
        if ($check->fetch()) {
            Response::error('Ya existe un proveedor registrado con el RUC suministrado.', 409);
        }

        $query = "INSERT INTO proveedores (ruc, razon_social, nombre_contacto, telefono, email, direccion, activo) 
                  VALUES (:ruc, :razon, :contacto, :tel, :email, :dir, 1)";
        
        $stmt = $db->prepare($query);
        $stmt->execute([
            ':ruc'      => $ruc,
            ':razon'    => $razonSocial,
            ':contacto' => $nombreContacto,
            ':tel'      => $telefono,
            ':email'    => $email,
            ':dir'      => $direccion
        ]);

        Response::exitoso([
            'id'           => (int)$db->lastInsertId(),
            'ruc'          => $ruc,
            'razon_social' => $razonSocial
        ], 'Proveedor registrado satisfactoriamente en el directorio oficial.', 201);
    }
}