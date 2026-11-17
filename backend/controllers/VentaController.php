<?php
namespace Controllers;

use Config\Database;
use Utils\Response;
use Middleware\AuthMiddleware;
use PDO;

class VentaController {

    // GET /api/ventas
    public static function listarVentas(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR', 'CAJERO'], $usuario);

        $db = Database::getConnection();
        $query = "SELECT pv.id AS pedido_id, pv.codigo_pedido, pv.tipo_comprobante, 
                         pv.serie_comprobante, pv.correlativo_comprobante,
                         CONCAT(pv.serie_comprobante, '-', pv.correlativo_comprobante) AS comprobante,
                         pv.canal_venta, pv.subtotal_gravado, pv.total_igv, pv.descuento_cupon, 
                         pv.descuento_puntos, pv.costo_flete, pv.total_pagar, pv.puntos_ganados,
                         pv.metodo_pago, pv.numero_operacion_banco, pv.voucher_bancario_url, pv.pago_conciliado, 
                         pv.estado_pedido, pv.created_at,
                         COALESCE(CONCAT(u_cli.nombres, ' ', u_cli.apellidos), 'CLIENTE VARIOS') AS cliente_nombre,
                         COALESCE(c.numero_documento, '00000000') AS cliente_documento,
                         CONCAT(u_caj.nombres, ' ', u_caj.apellidos) AS cajero_nombre,
                         (SELECT COUNT(*) FROM pedido_detalles pd WHERE pd.pedido_id = pv.id) AS total_items,
                         (SELECT GROUP_CONCAT(CONCAT(pd.cantidad, 'x ', pd.nombre_juguete) SEPARATOR ', ') 
                          FROM pedido_detalles pd WHERE pd.pedido_id = pv.id) AS resumen_items
                  FROM pedidos_ventas pv
                  LEFT JOIN clientes c ON pv.cliente_id = c.id
                  LEFT JOIN usuarios u_cli ON c.usuario_id = u_cli.id
                  LEFT JOIN usuarios u_caj ON pv.usuario_cajero_id = u_caj.id
                  ORDER BY pv.id DESC";

        $stmt = $db->query($query);
        $ventas = $stmt->fetchAll();

        Response::exitoso($ventas, 'Bandeja general de facturación y comprobantes.');
    }

    // POST /api/ventas/anular
    public static function anularVenta(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR'], $usuario);

        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];
        $pedidoId = (int)($cuerpo['pedido_id'] ?? 0);
        $motivo = trim($cuerpo['motivo'] ?? 'Devolución de mercadería / Error de facturación');

        if ($pedidoId <= 0) {
            Response::error('Identificador de comprobante de venta no válido.', 422);
        }

        $db = Database::getConnection();

        try {
            $db->beginTransaction();

            $vStmt = $db->prepare("SELECT id, serie_comprobante, correlativo_comprobante, estado_pedido 
                                   FROM pedidos_ventas WHERE id = :id FOR UPDATE");
            $vStmt->execute([':id' => $pedidoId]);
            $venta = $vStmt->fetch();

            if (!$venta) {
                throw new \Exception("El comprobante solicitado no existe.");
            }

            if ($venta['estado_pedido'] === 'ANULADO') {
                throw new \Exception("Este comprobante ya se encuentra formalmente anulado.");
            }

            $comprobanteRef = "{$venta['serie_comprobante']}-{$venta['correlativo_comprobante']}";

            $dStmt = $db->prepare("SELECT juguete_id, cantidad, precio_unitario FROM pedido_detalles WHERE pedido_id = :id");
            $dStmt->execute([':id' => $pedidoId]);
            $detalles = $dStmt->fetchAll();

            $upStock = $db->prepare("UPDATE juguetes SET stock_actual = stock_actual + :cant WHERE id = :jid");
            
            $kSql = "INSERT INTO kardex_movimientos (
                        juguete_id, usuario_id, tipo_movimiento, stock_anterior, 
                        cantidad, stock_actual, costo_unitario, glosa_referencia
                     ) VALUES (
                        :jid, :uid, 'AJUSTE_POSITIVO', :s_ant, 
                        :cant, :s_act, :costo, :glosa
                     )";
            $kStmt = $db->prepare($kSql);

            foreach ($detalles as $det) {
                $stStock = $db->prepare("SELECT stock_actual, precio_compra FROM juguetes WHERE id = :jid FOR UPDATE");
                $stStock->execute([':jid' => $det['juguete_id']]);
                $jData = $stStock->fetch();

                $stockAnt = (int)$jData['stock_actual'];
                $cantRestaurar = (int)$det['cantidad'];
                $stockNuevo = $stockAnt + $cantRestaurar;

                $upStock->execute([
                    ':cant' => $cantRestaurar,
                    ':jid'  => $det['juguete_id']
                ]);

                $kStmt->execute([
                    ':jid'   => $det['juguete_id'],
                    ':uid'   => $usuario['usuario_id'],
                    ':s_ant' => $stockAnt,
                    ':cant'  => $cantRestaurar,
                    ':s_act' => $stockNuevo,
                    ':costo' => $jData['precio_compra'] ?? $det['precio_unitario'],
                    ':glosa' => "Anulación de comprobante {$comprobanteRef}: {$motivo}"
                ]);
            }

            $anulStmt = $db->prepare("UPDATE pedidos_ventas SET estado_pedido = 'ANULADO' WHERE id = :id");
            $anulStmt->execute([':id' => $pedidoId]);

            $despStmt = $db->prepare("UPDATE despachos_logistica SET estado_envio = 'NO_ENTREGADO', observaciones = 'Pedido anulado' WHERE pedido_id = :id");
            $despStmt->execute([':id' => $pedidoId]);

            $db->commit();

            Response::exitoso([
                'pedido_id'   => $pedidoId,
                'comprobante' => $comprobanteRef,
                'estado'      => 'ANULADO'
            ], "Comprobante {$comprobanteRef} anulado exitosamente. Stock físico reingresado y auditado en Kardex.");

        } catch (\Throwable $e) {
            $db->rollBack();
            Response::error('Error crítico al anular venta: ' . $e->getMessage(), 500);
        }
    }

    // GET /api/ventas/calcular-flete
    public static function calcularFlete(): void {
        $latDestino = (float)($_GET['lat'] ?? 0.0);
        $lngDestino = (float)($_GET['lng'] ?? 0.0);

        if ($latDestino == 0.0 || $lngDestino == 0.0) {
            Response::error('Coordenadas geográficas de entrega requeridas.', 422);
        }

        $db = Database::getConnection();
        $empresa = $db->query("SELECT latitud_almacen, longitud_almacen, costo_flete_base, costo_flete_km FROM configuracion_empresa LIMIT 1")->fetch();

        $latOrigen = (float)$empresa['latitud_almacen'];
        $lngOrigen = (float)$empresa['longitud_almacen'];
        $fleteBase = (float)$empresa['costo_flete_base'];
        $fleteKm   = (float)$empresa['costo_flete_km'];

        $radioTierra = 6371.0;
        $dLat = deg2rad($latDestino - $latOrigen);
        $dLng = deg2rad($lngDestino - $lngOrigen);

        $a = sin($dLat / 2) * sin($dLat / 2) +
             cos(deg2rad($latOrigen)) * cos(deg2rad($latDestino)) *
             sin($dLng / 2) * sin($dLng / 2);

        $c = 2 * atan2(sqrt($a), sqrt(1 - $a));
        $distanciaKm = round($radioTierra * $c, 2);
        $costoFlete = round($fleteBase + ($distanciaKm * $fleteKm), 2);

        Response::exitoso([
            'almacen_origen' => ['lat' => $latOrigen, 'lng' => $lngOrigen],
            'destino'        => ['lat' => $latDestino, 'lng' => $lngDestino],
            'distancia_km'   => $distanciaKm,
            'flete_base'     => $fleteBase,
            'costo_por_km'   => $fleteKm,
            'total_flete'    => $costoFlete
        ], 'Tarifa logística calculada exitosamente.');
    }

    // GET /api/ventas/despachos
    public static function listarDespachos(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR', 'CAJERO'], $usuario);

        $db = Database::getConnection();
        $query = "SELECT d.id AS despacho_id, d.pedido_id, d.direccion_destino, d.referencia_destino,
                         d.latitud_destino, d.longitud_destino, d.distancia_km, d.costo_flete_calculado,
                         d.repartidor_asignado, d.telefono_repartidor,
                         d.estado_envio, d.fecha_entrega, d.updated_at,
                         pv.codigo_pedido, pv.total_pagar, pv.metodo_pago,
                         c.numero_documento AS cliente_documento,
                         CONCAT(u.nombres, ' ', u.apellidos) AS cliente_nombre,
                         u.telefono AS cliente_telefono
                  FROM despachos_logistica d
                  INNER JOIN pedidos_ventas pv ON d.pedido_id = pv.id
                  INNER JOIN clientes c ON pv.cliente_id = c.id
                  INNER JOIN usuarios u ON c.usuario_id = u.id
                  ORDER BY d.id DESC";

        $stmt = $db->query($query);
        $despachos = $stmt->fetchAll();

        Response::exitoso($despachos, 'Bandeja logística de despachos y repartos.');
    }

    // GET /api/ventas/mis-pedidos
    public static function pedidosCliente(): void {
        $usuario = AuthMiddleware::autenticar();
        $db = Database::getConnection();

        $clStmt = $db->prepare("SELECT id FROM clientes WHERE usuario_id = :uid LIMIT 1");
        $clStmt->execute([':uid' => (int)$usuario['usuario_id']]);
        $clienteId = $clStmt->fetchColumn();

        if (!$clienteId) {
            Response::exitoso([], 'Aún no registras pedidos a tu nombre.');
        }

        $query = "SELECT pv.id AS pedido_id, pv.codigo_pedido, pv.tipo_comprobante, 
                         CONCAT(pv.serie_comprobante, '-', pv.correlativo_comprobante) AS comprobante,
                         pv.total_pagar, pv.metodo_pago, pv.estado_pedido, pv.created_at,
                         COALESCE(d.estado_envio, 'POR_DESPACHAR') AS estado_envio,
                         COALESCE(d.direccion_destino, 'Entrega en tienda / Domicilio') AS direccion_destino,
                         COALESCE(d.distancia_km, 0.00) AS distancia_km,
                         d.repartidor_asignado, d.telefono_repartidor,
                         (SELECT COUNT(*) FROM pedido_detalles pd WHERE pd.pedido_id = pv.id) AS total_items,
                         (SELECT GROUP_CONCAT(pd.nombre_juguete SEPARATOR ', ') FROM pedido_detalles pd WHERE pd.pedido_id = pv.id) AS resumen_items
                  FROM pedidos_ventas pv
                  LEFT JOIN despachos_logistica d ON pv.id = d.pedido_id
                  WHERE pv.cliente_id = :cid
                  ORDER BY pv.id DESC";

        $stmt = $db->prepare($query);
        $stmt->execute([':cid' => (int)$clienteId]);
        $pedidos = $stmt->fetchAll();

        Response::exitoso($pedidos, 'Historial de compras y seguimiento de entrega.');
    }

    // PUT /api/ventas/cambiar-estado-despacho (Permite asignar repartidor y teléfono)
    public static function cambiarEstadoDespacho(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR', 'CAJERO'], $usuario);

        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];
        $despachoId = (int)($cuerpo['despacho_id'] ?? 0);
        $nuevoEstado = strtoupper(trim($cuerpo['nuevo_estado'] ?? ''));

        if ($despachoId <= 0 || !in_array($nuevoEstado, ['POR_DESPACHAR', 'EN_CAMINO', 'ENTREGADO', 'NO_ENTREGADO'], true)) {
            Response::error('Parámetros de despacho no válidos.', 422);
        }

        $db = Database::getConnection();

        $campos = [
            "estado_envio = :est",
            "fecha_entrega = " . ($nuevoEstado === 'ENTREGADO' ? "NOW()" : "NULL")
        ];
        $params = [':est' => $nuevoEstado, ':id' => $despachoId];

        if (array_key_exists('repartidor_asignado', $cuerpo)) {
            $campos[] = "repartidor_asignado = :rep";
            $params[':rep'] = !empty($cuerpo['repartidor_asignado']) ? trim($cuerpo['repartidor_asignado']) : null;
        }
        if (array_key_exists('telefono_repartidor', $cuerpo)) {
            $campos[] = "telefono_repartidor = :tel_rep";
            $params[':tel_rep'] = !empty($cuerpo['telefono_repartidor']) ? trim($cuerpo['telefono_repartidor']) : null;
        }

        $sql = "UPDATE despachos_logistica SET " . implode(', ', $campos) . " WHERE id = :id";
        $stmt = $db->prepare($sql);
        $stmt->execute($params);

        Response::exitoso(['despacho_id' => $despachoId, 'estado' => $nuevoEstado], 'Estado y asignación de reparto actualizados.');
    }

    // POST /api/ventas/subir-voucher (Sube captura de Yape/Plin/Transferencia)
    public static function subirVoucher(): void {
        $usuario = AuthMiddleware::autenticar();

        if (!isset($_FILES['voucher']) || $_FILES['voucher']['error'] !== UPLOAD_ERR_OK) {
            Response::error('No se ha recibido ninguna imagen de voucher válida.', 400);
        }

        $archivo = $_FILES['voucher'];
        if ($archivo['size'] > 5 * 1024 * 1024) {
            Response::error('La captura excede el límite máximo de 5 MB.', 422);
        }

        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->file($archivo['tmp_name']);
        $formatosPermitidos = [
            'image/jpeg' => 'jpg',
            'image/png'  => 'png',
            'image/webp' => 'webp'
        ];

        if (!array_key_exists($mime, $formatosPermitidos)) {
            Response::error('Formato no permitido. Solo se aceptan capturas JPG, PNG o WEBP.', 422);
        }

        $extension = $formatosPermitidos[$mime];
        $nombreArchivo = 'voucher_' . $usuario['usuario_id'] . '_' . time() . '_' . bin2hex(random_bytes(3)) . '.' . $extension;

        $carpetaDestino = dirname(__DIR__) . '/uploads/vouchers/';
        if (!is_dir($carpetaDestino)) {
            mkdir($carpetaDestino, 0755, true);
        }

        $rutaFisicaFinal = $carpetaDestino . $nombreArchivo;
        if (!move_uploaded_file($archivo['tmp_name'], $rutaFisicaFinal)) {
            Response::error('No se pudo guardar el voucher en el servidor.', 500);
        }

        $protocolo = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
        $host = $_SERVER['HTTP_HOST'] ?? 'joselewis11238.store';
        $urlVoucher = "{$protocolo}://{$host}/backend/uploads/vouchers/{$nombreArchivo}";

        Response::exitoso(['voucher_url' => $urlVoucher], 'Captura de voucher subida con éxito.');
    }

    // POST /api/ventas/crear
    public static function crear(): void {
        $usuarioAutenticado = AuthMiddleware::autenticar();
        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];
        $canalVenta = strtoupper(trim($cuerpo['canal_venta'] ?? 'POS'));

        if (!in_array($canalVenta, ['POS', 'WEB', 'MOVIL'], true)) {
            Response::error('Canal de venta no reconocido.', 422);
        }

        $db = Database::getConnection();
        $usuarioCajeroId = (int)$usuarioAutenticado['usuario_id'];
        $clienteId = null;

        if ($canalVenta === 'POS') {
            AuthMiddleware::autorizarRoles(['ADMINISTRADOR', 'CAJERO'], $usuarioAutenticado);
            if (isset($cuerpo['cliente_id']) && (int)$cuerpo['cliente_id'] > 0) {
                $clienteId = (int)$cuerpo['cliente_id'];
            }
        } else {
            $clStmt = $db->prepare("SELECT id FROM clientes WHERE usuario_id = :uid LIMIT 1");
            $clStmt->execute([':uid' => $usuarioCajeroId]);
            $clRow = $clStmt->fetch();

            if ($clRow && $clRow['id']) {
                $clienteId = (int)$clRow['id'];
            } else {
                $insCl = $db->prepare("INSERT INTO clientes (usuario_id, tipo_documento, numero_documento, puntos_club, nivel_fidelidad) 
                                       VALUES (:uid, 'DNI', CONCAT('USR-', LPAD(:uid2, 6, '0')), 0, 'ESTANDAR')");
                $insCl->execute([':uid' => $usuarioCajeroId, ':uid2' => $usuarioCajeroId]);
                $clienteId = (int)$db->lastInsertId();
            }
        }

        $tipoComprobante = strtoupper($cuerpo['tipo_comprobante'] ?? 'BOLETA');
        $metodoPago = strtoupper($cuerpo['metodo_pago'] ?? 'YAPE');
        $numeroOperacion = trim($cuerpo['numero_operacion'] ?? '');
        $voucherUrl = trim($cuerpo['voucher_url'] ?? '');
        $cuponCodigo = strtoupper(trim($cuerpo['cupon_codigo'] ?? ''));
        $canjearPuntos = (int)($cuerpo['canjear_puntos'] ?? 0);
        $despacho = $cuerpo['despacho'] ?? null;
        $items = $cuerpo['items'] ?? [];

        if (empty($items)) {
            Response::error('La venta debe incluir al menos un producto.', 422);
        }

        try {
            $db->beginTransaction();

            $empresa = $db->query("SELECT * FROM configuracion_empresa LIMIT 1")->fetch();
            $puntosPorSol = (int)$empresa['puntos_por_sol'];
            $solesPorPunto = (float)$empresa['soles_por_punto'];

            $subtotalVenta = 0.00;
            $itemsValidados = [];

            foreach ($items as $item) {
                $jugueteId = (int)($item['juguete_id'] ?? 0);
                $cantidad = (int)($item['cantidad'] ?? 0);

                if ($jugueteId <= 0 || $cantidad <= 0) {
                    throw new \Exception("Ítem de venta con formato de cantidad no válido.");
                }

                $jStmt = $db->prepare("SELECT id, nombre, precio_venta, precio_oferta, stock_actual FROM juguetes WHERE id = :id AND activo = 1 FOR UPDATE");
                $jStmt->execute([':id' => $jugueteId]);
                $juguete = $jStmt->fetch();

                if (!$juguete) {
                    throw new \Exception("El juguete con ID {$jugueteId} no existe en el catálogo.");
                }

                if ((int)$juguete['stock_actual'] < $cantidad) {
                    throw new \Exception("Stock insuficiente para '{$juguete['nombre']}'. Disponible: {$juguete['stock_actual']}.");
                }

                $precioFinal = ($juguete['precio_oferta'] !== null && (float)$juguete['precio_oferta'] > 0)
                    ? (float)$juguete['precio_oferta']
                    : (float)$juguete['precio_venta'];

                $subtotalLinea = round($precioFinal * $cantidad, 2);
                $subtotalVenta += $subtotalLinea;

                $itemsValidados[] = [
                    'juguete_id'     => $jugueteId,
                    'nombre'         => $juguete['nombre'],
                    'precio_unit'    => $precioFinal,
                    'cantidad'       => $cantidad,
                    'subtotal'       => $subtotalLinea,
                    'stock_anterior' => (int)$juguete['stock_actual'],
                    'stock_nuevo'    => (int)$juguete['stock_actual'] - $cantidad
                ];
            }

            $descuentoCupon = 0.00;
            if (!empty($cuponCodigo)) {
                $cStmt = $db->prepare("SELECT * FROM cupones WHERE codigo = :cod AND activo = 1 AND CURDATE() BETWEEN valido_desde AND valido_hasta FOR UPDATE");
                $cStmt->execute([':cod' => $cuponCodigo]);
                $cup = $cStmt->fetch();

                if ($cup && (int)$cup['usos_actuales'] < (int)$cup['limite_usos'] && $subtotalVenta >= (float)$cup['consumo_minimo']) {
                    $descuentoCupon = ($cup['tipo_descuento'] === 'PORCENTAJE')
                        ? round(($subtotalVenta * (float)$cup['valor_descuento']) / 100, 2)
                        : round(min((float)$cup['valor_descuento'], $subtotalVenta), 2);

                    $db->prepare("UPDATE cupones SET usos_actuales = usos_actuales + 1 WHERE id = :id")->execute([':id' => $cup['id']]);
                }
            }

            $descuentoPuntos = 0.00;
            if ($clienteId && $canjearPuntos > 0) {
                $clStmt = $db->prepare("SELECT puntos_club FROM clientes WHERE id = :cid FOR UPDATE");
                $clStmt->execute([':cid' => $clienteId]);
                $clData = $clStmt->fetch();

                $puntosDisponibles = (int)($clData['puntos_club'] ?? 0);
                if ($canjearPuntos > $puntosDisponibles) $canjearPuntos = $puntosDisponibles;

                $descuentoPuntos = round($canjearPuntos * $solesPorPunto, 2);
                $montoRestante = $subtotalVenta - $descuentoCupon;
                if ($descuentoPuntos > $montoRestante) {
                    $descuentoPuntos = $montoRestante;
                    $canjearPuntos = (int)ceil($descuentoPuntos / $solesPorPunto);
                }

                $db->prepare("UPDATE clientes SET puntos_club = puntos_club - :pts WHERE id = :cid")->execute([
                    ':pts' => $canjearPuntos,
                    ':cid' => $clienteId
                ]);
            }

            $costoFlete = 0.00;
            if ($despacho && isset($despacho['flete'])) {
                $costoFlete = round((float)$despacho['flete'], 2);
            }

            $totalAPagar = round(max(0.00, ($subtotalVenta - $descuentoCupon - $descuentoPuntos)) + $costoFlete, 2);
            $subtotalGravado = round($totalAPagar / 1.18, 2);
            $totalIgv = round($totalAPagar - $subtotalGravado, 2);

            $puntosGanados = ($clienteId) ? (int)floor($totalAPagar * $puntosPorSol) : 0;
            if ($clienteId && $puntosGanados > 0) {
                $db->prepare("UPDATE clientes SET puntos_club = puntos_club + :pts WHERE id = :cid")->execute([
                    ':pts' => $puntosGanados,
                    ':cid' => $clienteId
                ]);
            }

            $serie = match($tipoComprobante) {
                'FACTURA'    => 'F001',
                'TICKET_POS' => 'T001',
                default      => 'B001'
            };

            $corrStmt = $db->prepare("SELECT MAX(CAST(correlativo_comprobante AS UNSIGNED)) AS ultimo FROM pedidos_ventas WHERE serie_comprobante = :serie");
            $corrStmt->execute([':serie' => $serie]);
            $ultimoNum = (int)($corrStmt->fetch()['ultimo'] ?? 0);
            $nuevoCorrelativo = str_pad((string)($ultimoNum + 1), 6, '0', STR_PAD_LEFT);
            $codigoPedido = 'PED-' . date('Y') . '-' . str_pad((string)(rand(1, 99999)), 5, '0', STR_PAD_LEFT);

            $pagoConciliado = in_array($metodoPago, ['EFECTIVO', 'TARJETA_POS']) ? 1 : 0;
            if ($canalVenta === 'POS' && $metodoPago === 'YAPE') {
                $pagoConciliado = 1;
            }
            $estadoPedido = ($pagoConciliado === 1) ? 'PAGADO' : 'PENDIENTE_VERIFICACION';

            $vSql = "INSERT INTO pedidos_ventas (
                        codigo_pedido, tipo_comprobante, serie_comprobante, correlativo_comprobante,
                        cliente_id, usuario_cajero_id, canal_venta, subtotal_gravado, total_igv,
                        descuento_cupon, descuento_puntos, costo_flete, total_pagar, puntos_ganados,
                        puntos_canjeados, metodo_pago, numero_operacion_banco, voucher_bancario_url,
                        pago_conciliado, estado_pedido
                     ) VALUES (
                        :cod, :tipo, :serie, :corr,
                        :cid, :cajero, :canal, :grav, :igv,
                        :d_cup, :d_pts, :flete, :total, :p_gan,
                        :p_can, :metodo, :num_op, :v_url,
                        :conciliado, :estado
                     )";

            $vStmt = $db->prepare($vSql);
            $vStmt->execute([
                ':cod'        => $codigoPedido,
                ':tipo'       => $tipoComprobante,
                ':serie'      => $serie,
                ':corr'       => $nuevoCorrelativo,
                ':cid'        => $clienteId,
                ':cajero'     => $usuarioCajeroId,
                ':canal'      => $canalVenta,
                ':grav'       => $subtotalGravado,
                ':igv'        => $totalIgv,
                ':d_cup'      => $descuentoCupon,
                ':d_pts'      => $descuentoPuntos,
                ':flete'      => $costoFlete,
                ':total'      => $totalAPagar,
                ':p_gan'      => $puntosGanados,
                ':p_can'      => $canjearPuntos,
                ':metodo'     => $metodoPago,
                ':num_op'     => $numeroOperacion ?: null,
                ':v_url'      => $voucherUrl ?: null,
                ':conciliado' => $pagoConciliado,
                ':estado'     => $estadoPedido
            ]);

            $pedidoId = (int)$db->lastInsertId();

            $dSql = "INSERT INTO pedido_detalles (pedido_id, juguete_id, nombre_juguete, precio_unitario, cantidad, subtotal)
                     VALUES (:pid, :jid, :nom, :pre, :cant, :sub)";
            $dStmt = $db->prepare($dSql);

            $upStock = $db->prepare("UPDATE juguetes SET stock_actual = :stock_nuevo WHERE id = :jid");
            $kSql = "INSERT INTO kardex_movimientos (juguete_id, usuario_id, tipo_movimiento, stock_anterior, cantidad, stock_actual, costo_unitario, glosa_referencia) 
                     VALUES (:jid, :uid, 'SALIDA_VENTA', :s_ant, :cant, :s_act, :costo, :glosa)";
            $kStmt = $db->prepare($kSql);

            foreach ($itemsValidados as $item) {
                $dStmt->execute([
                    ':pid'  => $pedidoId,
                    ':jid'  => $item['juguete_id'],
                    ':nom'  => $item['nombre'],
                    ':pre'  => $item['precio_unit'],
                    ':cant' => $item['cantidad'],
                    ':sub'  => $item['subtotal']
                ]);

                $upStock->execute([':stock_nuevo' => $item['stock_nuevo'], ':jid' => $item['juguete_id']]);

                $kStmt->execute([
                    ':jid'   => $item['juguete_id'],
                    ':uid'   => $usuarioCajeroId,
                    ':s_ant' => $item['stock_anterior'],
                    ':cant'  => $item['cantidad'],
                    ':s_act' => $item['stock_nuevo'],
                    ':costo' => $item['precio_unit'],
                    ':glosa' => "Salida por venta {$canalVenta} {$serie}-{$nuevoCorrelativo}"
                ]);
            }

            if ($despacho && isset($despacho['direccion'])) {
                $despSql = "INSERT INTO despachos_logistica (pedido_id, direccion_destino, referencia_destino, latitud_destino, longitud_destino, distancia_km, costo_flete_calculado, estado_envio) 
                            VALUES (:pid, :dir, :ref, :lat, :lng, :dist, :flete, 'POR_DESPACHAR')";
                $despStmt = $db->prepare($despSql);
                $despStmt->execute([
                    ':pid'   => $pedidoId,
                    ':dir'   => trim($despacho['direccion']),
                    ':ref'   => trim($despacho['referencia'] ?? 'Entrega solicitada por cliente'),
                    ':lat'   => (float)($despacho['lat'] ?? -12.07452800),
                    ':lng'   => (float)($despacho['lng'] ?? -77.04944800),
                    ':dist'  => (float)($despacho['distancia_km'] ?? 0.00),
                    ':flete' => $costoFlete
                ]);
            }

            if ($canalVenta !== 'POS') {
                $db->prepare("DELETE FROM bolsa_compras WHERE usuario_id = :uid")->execute([':uid' => $usuarioCajeroId]);
            }

            $db->commit();

            Response::exitoso([
                'pedido_id'               => $pedidoId,
                'codigo_pedido'           => $codigoPedido,
                'tipo_comprobante'        => $tipoComprobante,
                'comprobante_correlativo' => "{$serie}-{$nuevoCorrelativo}",
                'total_pagado'            => $totalAPagar,
                'puntos_ganados'          => $puntosGanados
            ], 'Venta cerrada y auditada en Kardex.', 201);

        } catch (\Throwable $e) {
            $db->rollBack();
            Response::error('Error crítico en venta: ' . $e->getMessage(), 500);
        }
    }

    // PUT /api/ventas/conciliar-voucher
    public static function conciliarVoucher(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR', 'CAJERO'], $usuario);

        $cuerpo = json_decode(file_get_contents('php://input'), true) ?? [];
        $pedidoId = (int)($cuerpo['pedido_id'] ?? 0);

        if ($pedidoId <= 0) {
            Response::error('Identificador de pedido no suministrado.', 422);
        }

        $db = Database::getConnection();
        $stmt = $db->prepare("UPDATE pedidos_ventas SET pago_conciliado = 1, estado_pedido = 'PAGADO' WHERE id = :pid");
        $stmt->execute([':pid' => $pedidoId]);

        Response::exitoso(['pedido_id' => $pedidoId], 'Voucher conciliado.');
    }
}