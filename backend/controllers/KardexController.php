<?php
namespace Controllers;

use Config\Database;
use Utils\Response;
use Middleware\AuthMiddleware;
use PDO;

class KardexController {

    // GET /api/kardex (Auditoría cronológica de movimientos)
    public static function consultar(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR', 'ALMACENERO'], $usuario);

        $jugueteId = isset($_GET['juguete_id']) ? (int)$_GET['juguete_id'] : null;
        $tipo = isset($_GET['tipo']) ? trim($_GET['tipo']) : null;
        $desde = isset($_GET['desde']) ? trim($_GET['desde']) : null;
        $hasta = isset($_GET['hasta']) ? trim($_GET['hasta']) : null;

        $condiciones = ["1=1"];
        $params = [];

        if ($jugueteId && $jugueteId > 0) {
            $condiciones[] = "k.juguete_id = :jid";
            $params[':jid'] = $jugueteId;
        }

        if ($tipo && in_array($tipo, ['ENTRADA_COMPRA', 'SALIDA_VENTA', 'AJUSTE_POSITIVO', 'AJUSTE_NEGATIVO'], true)) {
            $condiciones[] = "k.tipo_movimiento = :tipo";
            $params[':tipo'] = $tipo;
        }

        if ($desde && !empty($desde)) {
            $condiciones[] = "DATE(k.created_at) >= :desde";
            $params[':desde'] = $desde;
        }

        if ($hasta && !empty($hasta)) {
            $condiciones[] = "DATE(k.created_at) <= :hasta";
            $params[':hasta'] = $hasta;
        }

        $whereClause = implode(" AND ", $condiciones);

        $db = Database::getConnection();
        $query = "SELECT k.id, k.tipo_movimiento, k.stock_anterior, k.cantidad, k.stock_actual, 
                         k.costo_unitario, k.glosa_referencia, k.created_at,
                         j.id AS juguete_id, j.codigo_sku, j.nombre AS juguete_nombre, j.marca,
                         CONCAT(u.nombres, ' ', u.apellidos) AS responsable_movimiento,
                         r.nombre AS responsable_rol
                  FROM kardex_movimientos k
                  INNER JOIN juguetes j ON k.juguete_id = j.id
                  INNER JOIN usuarios u ON k.usuario_id = u.id
                  INNER JOIN roles r ON u.rol_id = r.id
                  WHERE {$whereClause}
                  ORDER BY k.id DESC";

        $stmt = $db->prepare($query);
        $stmt->execute($params);
        $movimientos = $stmt->fetchAll();

        Response::exitoso($movimientos, 'Kardex físico y auditoría de movimientos contables.');
    }

    // POST /api/kardex/ajuste (Ajuste Manual de Inventario por Merma o Sobrante)
    public static function registrarAjuste(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR', 'ALMACENERO'], $usuario);

        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];
        $jugueteId = (int)($cuerpo['juguete_id'] ?? 0);
        $tipoAjuste = strtoupper(trim($cuerpo['tipo_movimiento'] ?? 'AJUSTE_NEGATIVO'));
        $cantidad = (int)($cuerpo['cantidad'] ?? 0);
        $glosa = trim($cuerpo['glosa'] ?? 'Ajuste físico de inventario');

        if ($jugueteId <= 0 || $cantidad <= 0 || empty($glosa)) {
            Response::error('Identificador de juguete, cantidad positiva y motivo son obligatorios.', 422);
        }

        if (!in_array($tipoAjuste, ['AJUSTE_POSITIVO', 'AJUSTE_NEGATIVO'], true)) {
            Response::error('Tipo de ajuste no válido. Debe ser AJUSTE_POSITIVO o AJUSTE_NEGATIVO.', 422);
        }

        $db = Database::getConnection();

        try {
            $db->beginTransaction();

            // 1. Obtener juguete con bloqueo pesimista
            $stmt = $db->prepare("SELECT id, nombre, stock_actual, precio_compra FROM juguetes WHERE id = :id AND activo = 1 FOR UPDATE");
            $stmt->execute([':id' => $jugueteId]);
            $juguete = $stmt->fetch();

            if (!$juguete) {
                throw new \Exception("El juguete seleccionado no existe o está inactivo.");
            }

            $stockAnterior = (int)$juguete['stock_actual'];

            if ($tipoAjuste === 'AJUSTE_NEGATIVO' && $stockAnterior < $cantidad) {
                throw new \Exception("No puede descontar {$cantidad} unidades porque el stock actual es de solo {$stockAnterior} unidades.");
            }

            $stockNuevo = ($tipoAjuste === 'AJUSTE_POSITIVO')
                ? ($stockAnterior + $cantidad)
                : ($stockAnterior - $cantidad);

            // 2. Actualizar stock físico en juguetes
            $upStock = $db->prepare("UPDATE juguetes SET stock_actual = :stock WHERE id = :id");
            $upStock->execute([':stock' => $stockNuevo, ':id' => $jugueteId]);

            // 3. Registrar movimiento en Kardex
            $kSql = "INSERT INTO kardex_movimientos (
                        juguete_id, usuario_id, tipo_movimiento, stock_anterior, 
                        cantidad, stock_actual, costo_unitario, glosa_referencia
                     ) VALUES (
                        :jid, :uid, :tipo, :s_ant, 
                        :cant, :s_act, :costo, :glosa
                     )";
            $kStmt = $db->prepare($kSql);
            $kStmt->execute([
                ':jid'   => $jugueteId,
                ':uid'   => $usuario['usuario_id'],
                ':tipo'  => $tipoAjuste,
                ':s_ant' => $stockAnterior,
                ':cant'  => $cantidad,
                ':s_act' => $stockNuevo,
                ':costo' => $juguete['precio_compra'],
                ':glosa' => $glosa
            ]);

            $db->commit();

            Response::exitoso([
                'juguete_id'     => $jugueteId,
                'juguete_nombre' => $juguete['nombre'],
                'stock_anterior' => $stockAnterior,
                'cantidad'       => $cantidad,
                'stock_nuevo'    => $stockNuevo,
                'tipo_ajuste'    => $tipoAjuste
            ], "Ajuste de inventario registrado con éxito. Nuevo stock físico: {$stockNuevo} unidades.");

        } catch (\Throwable $e) {
            $db->rollBack();
            Response::error('Error al procesar ajuste de inventario: ' . $e->getMessage(), 500);
        }
    }
}