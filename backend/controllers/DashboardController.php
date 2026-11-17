<?php
namespace Controllers;

use Config\Database;
use Utils\Response;
use Middleware\AuthMiddleware;
use PDO;

class DashboardController {

    // GET /api/dashboard/kpis
    public static function kpis(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR'], $usuario);

        $db = Database::getConnection();

        $ventasMes = $db->query("SELECT COALESCE(SUM(total_pagar), 0) AS total_mes, COUNT(id) AS total_pedidos 
                                 FROM pedidos_ventas 
                                 WHERE estado_pedido != 'ANULADO' 
                                   AND MONTH(created_at) = MONTH(CURRENT_DATE()) 
                                   AND YEAR(created_at) = YEAR(CURRENT_DATE())")->fetch();

        $quiebres = $db->query("SELECT COUNT(id) AS total_quiebres FROM juguetes WHERE stock_actual <= stock_minimo AND activo = 1")->fetch();

        $clientes = $db->query("SELECT COUNT(id) AS total_clientes FROM clientes")->fetch();

        $metodos = $db->query("SELECT metodo_pago, COALESCE(SUM(total_pagar), 0) AS monto, COUNT(id) AS cantidad 
                               FROM pedidos_ventas 
                               WHERE estado_pedido != 'ANULADO' 
                               GROUP BY metodo_pago")->fetchAll();

        $topJuguetes = $db->query("SELECT pd.nombre_juguete, SUM(pd.cantidad) AS total_unidades, SUM(pd.subtotal) AS total_recaudado 
                                   FROM pedido_detalles pd 
                                   INNER JOIN pedidos_ventas pv ON pd.pedido_id = pv.id 
                                   WHERE pv.estado_pedido != 'ANULADO' 
                                   GROUP BY pd.juguete_id, pd.nombre_juguete 
                                   ORDER BY total_unidades DESC 
                                   LIMIT 5")->fetchAll();

        $ultimos7Dias = $db->query("SELECT DATE(created_at) AS fecha, COALESCE(SUM(total_pagar), 0) AS total 
                                    FROM pedidos_ventas 
                                    WHERE estado_pedido != 'ANULADO' 
                                      AND created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) 
                                    GROUP BY DATE(created_at) 
                                    ORDER BY fecha ASC")->fetchAll();

        // Participación real de ventas por categoría en soles
        $ventasCategorias = $db->query("SELECT c.nombre, COALESCE(SUM(pd.subtotal), 0) AS total
                                        FROM pedido_detalles pd
                                        INNER JOIN pedidos_ventas pv ON pd.pedido_id = pv.id
                                        INNER JOIN juguetes j ON pd.juguete_id = j.id
                                        INNER JOIN categorias c ON j.categoria_id = c.id
                                        WHERE pv.estado_pedido != 'ANULADO'
                                        GROUP BY c.id, c.nombre
                                        ORDER BY total DESC")->fetchAll();

        Response::exitoso([
            'ingresos_mes'      => (float)$ventasMes['total_mes'],
            'pedidos_mes'       => (int)$ventasMes['total_pedidos'],
            'quiebres_stock'    => (int)$quiebres['total_quiebres'],
            'total_clientes'    => (int)$clientes['total_clientes'],
            'ventas_metodos'    => $metodos,
            'top_juguetes'      => $topJuguetes,
            'grafico_semanal'   => $ultimos7Dias,
            'ventas_categorias' => $ventasCategorias
        ], 'Tablero de control ejecutivo consolidado.');
    }

    // GET /api/dashboard/reporte-ventas
    public static function reporteVentas(): void {
        $usuario = AuthMiddleware::autenticar();
        AuthMiddleware::autorizarRoles(['ADMINISTRADOR'], $usuario);

        $desde = $_GET['desde'] ?? date('Y-m-01');
        $hasta = $_GET['hasta'] ?? date('Y-m-d');

        $db = Database::getConnection();
        $query = "SELECT pv.id, pv.codigo_pedido, pv.tipo_comprobante, 
                         CONCAT(pv.serie_comprobante, '-', pv.correlativo_comprobante) AS comprobante,
                         pv.canal_venta, pv.subtotal_gravado, pv.total_igv, pv.descuento_cupon, 
                         pv.total_pagar, pv.metodo_pago, pv.estado_pedido, pv.created_at,
                         COALESCE(CONCAT(u.nombres, ' ', u.apellidos), 'Cliente Mostrador') AS cliente_nombre,
                         c.numero_documento AS cliente_documento
                  FROM pedidos_ventas pv
                  LEFT JOIN clientes c ON pv.cliente_id = c.id
                  LEFT JOIN usuarios u ON c.usuario_id = u.id
                  WHERE DATE(pv.created_at) BETWEEN :desde AND :hasta
                  ORDER BY pv.id DESC";

        $stmt = $db->prepare($query);
        $stmt->execute([':desde' => $desde, ':hasta' => $hasta]);
        $ventas = $stmt->fetchAll();

        $totalGeneral = array_sum(array_column($ventas, 'total_pagar'));
        $totalIgv = array_sum(array_column($ventas, 'total_igv'));

        Response::exitoso([
            'rango'         => ['desde' => $desde, 'hasta' => $hasta],
            'total_ventas'  => round($totalGeneral, 2),
            'total_igv'     => round($totalIgv, 2),
            'conteo'        => count($ventas),
            'registros'     => $ventas
        ], 'Reporte de ventas contable recuperado.');
    }
}