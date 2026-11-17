import pool from '../config/database.js';
import { exitoso, error, obtenerFechaHoraPeru } from '../utils/response.js';

export async function kpis(_req, res) {
  try {
    const [ventasMesRows] = await pool.query(`
      SELECT COALESCE(SUM(total_pagar), 0) AS total_mes, COUNT(id) AS total_pedidos
      FROM pedidos_ventas
      WHERE estado_pedido != 'ANULADO'
        AND MONTH(created_at) = MONTH(CURRENT_DATE())
        AND YEAR(created_at) = YEAR(CURRENT_DATE())
    `);
    const ventasMes = ventasMesRows[0] || { total_mes: 0, total_pedidos: 0 };

    const [quiebresRows] = await pool.query(
      'SELECT COUNT(id) AS total_quiebres FROM juguetes WHERE stock_actual <= stock_minimo AND activo = 1'
    );
    const [clientesRows] = await pool.query('SELECT COUNT(id) AS total_clientes FROM clientes');

    const [metodos] = await pool.query(`
      SELECT metodo_pago, COALESCE(SUM(total_pagar), 0) AS monto, COUNT(id) AS cantidad
      FROM pedidos_ventas
      WHERE estado_pedido != 'ANULADO'
      GROUP BY metodo_pago
    `);

    const [topJuguetes] = await pool.query(`
      SELECT pd.nombre_juguete, SUM(pd.cantidad) AS total_unidades, SUM(pd.subtotal) AS total_recaudado
      FROM pedido_detalles pd
      INNER JOIN pedidos_ventas pv ON pd.pedido_id = pv.id
      WHERE pv.estado_pedido != 'ANULADO'
      GROUP BY pd.juguete_id, pd.nombre_juguete
      ORDER BY total_unidades DESC
      LIMIT 5
    `);

    const [ultimos7Dias] = await pool.query(`
      SELECT DATE(created_at) AS fecha, COALESCE(SUM(total_pagar), 0) AS total
      FROM pedidos_ventas
      WHERE estado_pedido != 'ANULADO'
        AND created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
      GROUP BY DATE(created_at)
      ORDER BY fecha ASC
    `);

    const [ventasCategorias] = await pool.query(`
      SELECT c.nombre, COALESCE(SUM(pd.subtotal), 0) AS total
      FROM pedido_detalles pd
      INNER JOIN pedidos_ventas pv ON pd.pedido_id = pv.id
      INNER JOIN juguetes j ON pd.juguete_id = j.id
      INNER JOIN categorias c ON j.categoria_id = c.id
      WHERE pv.estado_pedido != 'ANULADO'
      GROUP BY c.id, c.nombre
      ORDER BY total DESC
    `);

    return exitoso(
      res,
      {
        ingresos_mes: Number(ventasMes.total_mes),
        pedidos_mes: Number(ventasMes.total_pedidos),
        quiebres_stock: Number(quiebresRows[0]?.total_quiebres || 0),
        total_clientes: Number(clientesRows[0]?.total_clientes || 0),
        ventas_metodos: metodos,
        top_juguetes: topJuguetes,
        grafico_semanal: ultimos7Dias,
        ventas_categorias: ventasCategorias
      },
      'Tablero de control ejecutivo consolidado.'
    );
  } catch (err) {
    return error(res, `Error al consultar KPIs: ${err.message}`, 500);
  }
}

export async function reporteVentas(req, res) {
  try {
    const hoy = obtenerFechaHoraPeru().slice(0, 10);
    const desde = String(req.query?.desde || `${hoy.slice(0, 7)}-01`);
    const hasta = String(req.query?.hasta || hoy);

    const query = `
      SELECT pv.id, pv.codigo_pedido, pv.tipo_comprobante,
             CONCAT(pv.serie_comprobante, '-', pv.correlativo_comprobante) AS comprobante,
             pv.canal_venta, pv.subtotal_gravado, pv.total_igv, pv.descuento_cupon,
             pv.total_pagar, pv.metodo_pago, pv.estado_pedido, pv.created_at,
             COALESCE(CONCAT(u.nombres, ' ', u.apellidos), 'Cliente Mostrador') AS cliente_nombre,
             c.numero_documento AS cliente_documento
      FROM pedidos_ventas pv
      LEFT JOIN clientes c ON pv.cliente_id = c.id
      LEFT JOIN usuarios u ON c.usuario_id = u.id
      WHERE DATE(pv.created_at) BETWEEN ? AND ?
      ORDER BY pv.id DESC
    `;

    const [ventas] = await pool.execute(query, [desde, hasta]);
    const totalGeneral = ventas.reduce((acc, v) => acc + Number(v.total_pagar || 0), 0);
    const totalIgv = ventas.reduce((acc, v) => acc + Number(v.total_igv || 0), 0);

    return exitoso(
      res,
      {
        rango: { desde, hasta },
        total_ventas: Number(totalGeneral.toFixed(2)),
        total_igv: Number(totalIgv.toFixed(2)),
        conteo: ventas.length,
        registros: ventas
      },
      'Reporte de ventas contable recuperado.'
    );
  } catch (err) {
    return error(res, `Error al generar reporte de ventas: ${err.message}`, 500);
  }
}