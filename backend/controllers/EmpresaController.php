<?php
namespace Controllers;

use Config\Database;
use Utils\Response;
use Middleware\AuthMiddleware;
use PDO;

class EmpresaController {

    // GET /api/empresa/configuracion (Público para Web y Celular)
    public static function obtener(): void {
        $db = Database::getConnection();
        $stmt = $db->query("SELECT id, ruc, razon_social, nombre_comercial, direccion_fiscal,
                                   departamento, provincia, distrito, latitud_almacen, longitud_almacen,
                                   telefono_contacto, correo_contacto, costo_flete_base, costo_flete_km,
                                   puntos_por_sol, soles_por_punto, updated_at
                            FROM configuracion_empresa 
                            WHERE id = 1 
                            LIMIT 1");
        $config = $stmt->fetch();

        Response::exitoso($config, 'Parámetros dinámicos corporativos.');
    }

    // PUT /api/empresa/configuracion (Solo Administrador)
    public static function actualizar(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR'], $usuario);

        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];

        $nombreComercial = trim($cuerpo['nombre_comercial'] ?? '');
        $razonSocial     = trim($cuerpo['razon_social'] ?? '');
        $telefono        = trim($cuerpo['telefono_contacto'] ?? '');
        $correo          = filter_var($cuerpo['correo_contacto'] ?? '', FILTER_VALIDATE_EMAIL);
        $direccion       = trim($cuerpo['direccion_fiscal'] ?? '');
        $fleteBase       = (float)($cuerpo['costo_flete_base'] ?? 5.00);
        $fleteKm         = (float)($cuerpo['costo_flete_km'] ?? 1.50);

        if (empty($nombreComercial) || empty($razonSocial) || !$correo) {
            Response::error('Los datos corporativos principales son obligatorios.', 422);
        }

        $db = Database::getConnection();
        $query = "UPDATE configuracion_empresa 
                  SET nombre_comercial = :nom, razon_social = :razon, telefono_contacto = :tel, 
                      correo_contacto = :correo, direccion_fiscal = :dir, costo_flete_base = :f_base, 
                      costo_flete_km = :f_km 
                  WHERE id = 1";

        $stmt = $db->prepare($query);
        $stmt->execute([
            ':nom'    => $nombreComercial,
            ':razon'  => $razonSocial,
            ':tel'    => $telefono,
            ':correo' => $correo,
            ':dir'    => $direccion,
            ':f_base' => $fleteBase,
            ':f_km'   => $fleteKm
        ]);

        Response::exitoso(null, 'Identidad corporativa y tarifas logísticas actualizadas en caliente.');
    }
}