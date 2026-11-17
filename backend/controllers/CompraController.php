<?php
namespace Controllers;

use Config\Database;
use Utils\Response;
use Middleware\AuthMiddleware;
use PDO;

class CompraController {

    // GET /api/compras
    public static function listar(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR', 'ALMACENERO'], $usuario);

        $db = Database::getConnection();
        $query = "SELECT c.id, c.tipo_comprobante, c.serie_comprobante, c.numero_comprobante, 
                         c.total_gravado, c.total_igv, c.total_compra, c.fecha_emision, 
                         p.razon_social AS proveedor_nombre, p.ruc AS proveedor_ruc,
                         CONCAT(u.nombres, ' ', u.apellidos) AS usuario_almacenero
                  FROM compras c
                  INNER JOIN proveedores p ON c.proveedor_id = p.id
                  INNER JOIN usuarios u ON c.usuario_almacenero_id = u.id
                  ORDER BY c.id DESC";

        $stmt = $db->query($query);
        $compras = $stmt->fetchAll();

        Response::exitoso($compras, 'Historial de compras y órdenes de abastecimiento.');
    }

    // GET /api/compras/detalle?id=1
    public static function detalle(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR', 'ALMACENERO'], $usuario);

        $compraId = (int)($_GET['id'] ?? 0);
        if ($compraId <= 0) {
            Response::error('Identificador de compra no válido.', 422);
        }

        $db = Database::getConnection();

        // Encabezado de compra
        $query = "SELECT c.*, p.razon_social AS proveedor_nombre, p.ruc AS proveedor_ruc, p.direccion AS proveedor_direccion,
                         CONCAT(u.nombres, ' ', u.apellidos) AS usuario_almacenero
                  FROM compras c
                  INNER JOIN proveedores p ON c.proveedor_id = p.id
                  INNER JOIN usuarios u ON c.usuario_almacenero_id = u.id
                  WHERE c.id = :id LIMIT 1";

        $stmt = $db->prepare($query);
        $stmt->execute([':id' => $compraId]);
        $compra = $stmt->fetch();

        if (!$compra) {
            Response::error('La orden de compra solicitada no existe.', 404);
        }

        // Ítems comprados
        $dQuery = "SELECT cd.id, cd.juguete_id, j.codigo_sku, j.nombre AS juguete_nombre, 
                          j.marca, cd.cantidad, cd.costo_unitario, cd.subtotal
                   FROM compra_detalles cd
                   INNER JOIN juguetes j ON cd.juguete_id = j.id
                   WHERE cd.compra_id = :compra_id";

        $dStmt = $db->prepare($dQuery);
        $dStmt->execute([':compra_id' => $compraId]);
        $compra['items'] = $dStmt->fetchAll();

        Response::exitoso($compra, 'Detalle de comprobante de compra recuperado.');
    }

    // POST /api/compras
    // Registro transaccional ACID con actualización de stock y Kardex
    public static function registrar(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR', 'ALMACENERO'], $usuario);

        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];

        $proveedorId = (int)($cuerpo['proveedor_id'] ?? 0);
        $tipoComprobante = strtoupper($cuerpo['tipo_comprobante'] ?? 'FACTURA');
        $serie = strtoupper(trim($cuerpo['serie_comprobante'] ?? ''));
        $numero = trim($cuerpo['numero_comprobante'] ?? '');
        $fechaEmision = trim($cuerpo['fecha_emision'] ?? date('Y-m-d'));
        $observaciones = trim($cuerpo['observaciones'] ?? '');
        $items = $cuerpo['items'] ?? [];

        if ($proveedorId <= 0 || empty($serie) || empty($numero) || empty($items)) {
            Response::error('Debe indicar proveedor, comprobante y al menos un producto a ingresar.', 422);
        }

        if (!in_array($tipoComprobante, ['FACTURA', 'BOLETA', 'GUIA_REMISION'], true)) {
            $tipoComprobante = 'FACTURA';
        }

        $db = Database::getConnection();

        try {
            $db->beginTransaction();

            // Calcular totales del comprobante
            $totalGravado = 0.00;
            $itemsProcesados = [];

            foreach ($items as $item) {
                $jugueteId = (int)($item['juguete_id'] ?? 0);
                $cantidad = (int)($item['cantidad'] ?? 0);
                $costoUnitario = (float)($item['costo_unitario'] ?? 0.0);

                if ($jugueteId <= 0 || $cantidad <= 0 || $costoUnitario <= 0) {
                    throw new \Exception("Datos inválidos en uno de los ítems de compra.");
                }

                // Verificar existencia y obtener stock actual con bloqueo pesimista FOR UPDATE
                $jStmt = $db->prepare("SELECT id, nombre, stock_actual FROM juguetes WHERE id = :id AND activo = 1 FOR UPDATE");
                $jStmt->execute([':id' => $jugueteId]);
                $juguete = $jStmt->fetch();

                if (!$juguete) {
                    throw new \Exception("El juguete con ID {$jugueteId} no existe o se encuentra inactivo.");
                }

                $subtotalLinea = round($cantidad * $costoUnitario, 2);
                $totalGravado += $subtotalLinea;

                $itemsProcesados[] = [
                    'juguete_id'     => $jugueteId,
                    'nombre'         => $juguete['nombre'],
                    'cantidad'       => $cantidad,
                    'costo_unitario' => $costoUnitario,
                    'subtotal'       => $subtotalLinea,
                    'stock_anterior' => (int)$juguete['stock_actual'],
                    'stock_nuevo'    => (int)$juguete['stock_actual'] + $cantidad
                ];
            }

            // Cálculo fiscal SUNAT: Base imponible e IGV del 18%
            $totalGravado = round($totalGravado, 2);
            $totalIgv = round($totalGravado * 0.18, 2);
            $totalCompra = round($totalGravado + $totalIgv, 2);

            // 1. Insertar comprobante maestro de compra
            $compraSql = "INSERT INTO compras (
                            proveedor_id, usuario_almacenero_id, tipo_comprobante, serie_comprobante, 
                            numero_comprobante, total_gravado, total_igv, total_compra, fecha_emision, observaciones
                          ) VALUES (
                            :prov, :uid, :tipo, :serie, 
                            :num, :grav, :igv, :tot, :fecha, :obs
                          )";

            $cStmt = $db->prepare($compraSql);
            $cStmt->execute([
                ':prov'  => $proveedorId,
                ':uid'   => $usuario['usuario_id'],
                ':tipo'  => $tipoComprobante,
                ':serie' => $serie,
                ':num'   => $numero,
                ':grav'  => $totalGravado,
                ':igv'   => $totalIgv,
                ':tot'   => $totalCompra,
                ':fecha' => $fechaEmision,
                ':obs'   => $observaciones
            ]);

            $compraId = (int)$db->lastInsertId();

            // 2. Insertar detalles, actualizar stock y registrar en Kardex
            $dSql = "INSERT INTO compra_detalles (compra_id, juguete_id, cantidad, costo_unitario, subtotal) 
                     VALUES (:cid, :jid, :cant, :costo, :sub)";
            $dStmt = $db->prepare($dSql);

            $upStockSql = "UPDATE juguetes SET stock_actual = :stock_act, precio_compra = :p_compra WHERE id = :jid";
            $upStockStmt = $db->prepare($upStockSql);

            $kardexSql = "INSERT INTO kardex_movimientos (
                            juguete_id, usuario_id, tipo_movimiento, stock_anterior, 
                            cantidad, stock_actual, costo_unitario, glosa_referencia
                          ) VALUES (
                            :jid, :uid, 'ENTRADA_COMPRA', :s_ant, 
                            :cant, :s_act, :costo, :glosa
                          )";
            $kardexStmt = $db->prepare($kardexSql);

            foreach ($itemsProcesados as $item) {
                // Detalle
                $dStmt->execute([
                    ':cid'   => $compraId,
                    ':jid'   => $item['juguete_id'],
                    ':cant'  => $item['cantidad'],
                    ':costo' => $item['costo_unitario'],
                    ':sub'   => $item['subtotal']
                ]);

                // Actualizar stock y costo de compra del producto
                $upStockStmt->execute([
                    ':stock_act' => $item['stock_nuevo'],
                    ':p_compra'  => $item['costo_unitario'],
                    ':jid'       => $item['juguete_id']
                ]);

                // Kardex oficial
                $glosa = "Ingreso por {$tipoComprobante} {$serie}-{$numero}";
                $kardexStmt->execute([
                    ':jid'   => $item['juguete_id'],
                    ':uid'   => $usuario['usuario_id'],
                    ':s_ant' => $item['stock_anterior'],
                    ':cant'  => $item['cantidad'],
                    ':s_act' => $item['stock_nuevo'],
                    ':costo' => $item['costo_unitario'],
                    ':glosa' => $glosa
                ]);
            }

            $db->commit();

            Response::exitoso([
                'compra_id'        => $compraId,
                'serie_numero'     => "{$serie}-{$numero}",
                'total_compra'     => $totalCompra,
                'items_ingresados' => count($itemsProcesados)
            ], 'Abastecimiento de almacén registrado e ingresado al Kardex exitosamente.', 201);

        } catch (\Throwable $e) {
            $db->rollBack();
            Response::error('Error transaccional al procesar compra: ' . $e->getMessage(), 500);
        }
    }
}