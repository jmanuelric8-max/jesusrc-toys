<?php
namespace Controllers;

use Config\Database;
use Utils\Response;
use Middleware\AuthMiddleware;
use PDO;

class CuponController {

    // GET /api/cupones (Listado de cupones con métricas de uso para Administrador)
    public static function listar(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR'], $usuario);

        $db = Database::getConnection();
        $query = "SELECT id, codigo, descripcion, tipo_descuento, valor_descuento, 
                         consumo_minimo, limite_usos, usos_actuales, valido_desde, 
                         valido_hasta, activo,
                         ROUND((usos_actuales / limite_usos) * 100, 1) AS porcentaje_consumido,
                         (CURDATE() BETWEEN valido_desde AND valido_hasta AND activo = 1 AND usos_actuales < limite_usos) AS es_vigente
                  FROM cupones 
                  ORDER BY id DESC";

        $stmt = $db->query($query);
        $cupones = $stmt->fetchAll();

        Response::exitoso($cupones, 'Directorio corporativo de cupones de promoción.');
    }

    // GET /api/cupones/disponibles (Cupones vigentes visibles para usuarios autenticados en Mi Club)
    public static function disponibles(): void {
        AuthMiddleware::autenticar();

        $db = Database::getConnection();
        $query = "SELECT id, codigo, descripcion, tipo_descuento, valor_descuento, 
                         consumo_minimo, valido_desde, valido_hasta
                  FROM cupones
                  WHERE activo = 1
                    AND CURDATE() BETWEEN valido_desde AND valido_hasta
                    AND usos_actuales < limite_usos
                  ORDER BY valor_descuento DESC";

        $stmt = $db->query($query);
        $cupones = $stmt->fetchAll();

        Response::exitoso($cupones, 'Cupones promocionales vigentes disponibles.');
    }

    // POST /api/cupones (Creación de nuevo cupón comercial)
    public static function crear(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR'], $usuario);

        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];

        $codigo = strtoupper(trim($cuerpo['codigo'] ?? ''));
        $descripcion = trim($cuerpo['descripcion'] ?? '');
        $tipoDescuento = strtoupper(trim($cuerpo['tipo_descuento'] ?? 'PORCENTAJE'));
        $valorDescuento = (float)($cuerpo['valor_descuento'] ?? 0.0);
        $consumoMinimo = (float)($cuerpo['consumo_minimo'] ?? 0.0);
        $limiteUsos = (int)($cuerpo['limite_usos'] ?? 100);
        $validoDesde = trim($cuerpo['valido_desde'] ?? date('Y-m-d'));
        $validoHasta = trim($cuerpo['valido_hasta'] ?? date('Y-12-31'));

        if (empty($codigo) || empty($descripcion) || $valorDescuento <= 0 || $limiteUsos <= 0) {
            Response::error('Complete todos los campos obligatorios del cupón promocional.', 422);
        }

        if (!in_array($tipoDescuento, ['PORCENTAJE', 'MONTO_FIJO'], true)) {
            $tipoDescuento = 'PORCENTAJE';
        }

        $db = Database::getConnection();

        $check = $db->prepare("SELECT id FROM cupones WHERE codigo = :cod LIMIT 1");
        $check->execute([':cod' => $codigo]);
        if ($check->fetch()) {
            Response::error('Ya existe una campaña o cupón con el código suministrado.', 409);
        }

        $query = "INSERT INTO cupones (
                    codigo, descripcion, tipo_descuento, valor_descuento, 
                    consumo_minimo, limite_usos, usos_actuales, valido_desde, 
                    valido_hasta, activo
                  ) VALUES (
                    :cod, :desc, :tipo, :val, 
                    :min, :lim, 0, :desde, 
                    :hasta, 1
                  )";

        $stmt = $db->prepare($query);
        $stmt->execute([
            ':cod'   => $codigo,
            ':desc'  => $descripcion,
            ':tipo'  => $tipoDescuento,
            ':val'   => $valorDescuento,
            ':min'   => $consumoMinimo,
            ':lim'   => $limiteUsos,
            ':desde' => $validoDesde,
            ':hasta' => $validoHasta
        ]);

        Response::exitoso([
            'id'     => (int)$db->lastInsertId(),
            'codigo' => $codigo
        ], 'Cupón corporativo creado y habilitado en el motor de ventas.', 201);
    }

    // PUT /api/cupones/cambiar-estado
    public static function cambiarEstado(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR'], $usuario);

        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];
        $cuponId = (int)($cuerpo['cupon_id'] ?? 0);
        $nuevoEstado = isset($cuerpo['activo']) ? (int)$cuerpo['activo'] : null;

        if ($cuponId <= 0 || !in_array($nuevoEstado, [0, 1], true)) {
            Response::error('Identificador y estado del cupón requeridos.', 422);
        }

        $db = Database::getConnection();
        $stmt = $db->prepare("UPDATE cupones SET activo = :act WHERE id = :id");
        $stmt->execute([':act' => $nuevoEstado, ':id' => $cuponId]);

        Response::exitoso(['cupon_id' => $cuponId, 'activo' => $nuevoEstado], 'Estado del cupón actualizado.');
    }

    // POST /api/cupones/validar (Utilizado por POS y Checkout)
    public static function validar(): void {
        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];
        $codigo = strtoupper(trim($cuerpo['codigo'] ?? ''));
        $montoCompra = (float)($cuerpo['monto_compra'] ?? 0.0);

        if (empty($codigo)) {
            Response::error('Debe suministrar el código de cupón.', 422);
        }

        $db = Database::getConnection();
        $query = "SELECT * FROM cupones 
                  WHERE codigo = :codigo AND activo = 1 
                    AND CURDATE() BETWEEN valido_desde AND valido_hasta 
                  LIMIT 1";

        $stmt = $db->prepare($query);
        $stmt->execute([':codigo' => $codigo]);
        $cupon = $stmt->fetch();

        if (!$cupon) {
            Response::error('El cupón ingresado no existe, caducó o no se encuentra activo.', 404);
        }

        if ((int)$cupon['usos_actuales'] >= (int)$cupon['limite_usos']) {
            Response::error('El cupón ha agotado su límite máximo de canjes comerciales.', 400);
        }

        if ($montoCompra < (float)$cupon['consumo_minimo']) {
            $minimoFmt = number_format($cupon['consumo_minimo'], 2);
            Response::error("Este cupón requiere una compra mínima de S/ {$minimoFmt}.", 400);
        }

        $descuento = 0.00;
        if ($cupon['tipo_descuento'] === 'PORCENTAJE') {
            $descuento = round(($montoCompra * (float)$cupon['valor_descuento']) / 100, 2);
        } else {
            $descuento = round(min((float)$cupon['valor_descuento'], $montoCompra), 2);
        }

        Response::exitoso([
            'cupon_id'        => (int)$cupon['id'],
            'codigo'          => $cupon['codigo'],
            'tipo_descuento'  => $cupon['tipo_descuento'],
            'valor_descuento' => (float)$cupon['valor_descuento'],
            'descuento_soles' => $descuento,
            'nuevo_total'     => round($montoCompra - $descuento, 2)
        ], 'Cupón corporativo aplicado satisfactoriamente.');
    }
}