import pool from '../config/database.js';
import { exitoso, error, obtenerFechaHoraPeru } from '../utils/response.js';

export async function listar(_req, res) {
  try {
    const query = `
      SELECT c.id, c.tipo_comprobante, c.serie_comprobante, c.numero_comprobante,
             c.total_gravado, c.total_igv, c.total_compra, c.fecha_emision,
             p.razon_social AS proveedor_nombre, p.ruc AS proveedor_ruc,
             CONCAT(u.nombres, ' ', u.apellidos) AS usuario_almacenero
      FROM compras c
      INNER JOIN proveedores p ON c.proveedor_id = p.id
      INNER JOIN usuarios u ON c.usuario_almacenero_id = u.id
      ORDER BY c.id DESC
    `;
    const [rows] = await pool.query(query);
    return exitoso(res, rows, 'Historial de compras y órdenes de abastecimiento.');
  } catch (err) {
    return error(res, `Error al listar compras: ${err.message}`, 500);
  }
}

export async function detalle(req, res) {
  try {
    const compraId = Number(req.query?.id || 0);
    if (compraId <= 0) {
      return error(res, 'Identificador de compra no válido.', 422);
    }

    const [rows] = await pool.execute(
      `SELECT c.*, p.razon_social AS proveedor_nombre, p.ruc AS proveedor_ruc, p.direccion AS proveedor_direccion,
              CONCAT(u.nombres, ' ', u.apellidos) AS usuario_almacenero
       FROM compras c
       INNER JOIN proveedores p ON c.proveedor_id = p.id
       INNER JOIN usuarios u ON c.usuario_almacenero_id = u.id
       WHERE c.id = ?
       LIMIT 1`,
      [compraId]
    );

    const compra = rows[0];
    if (!compra) {
      return error(res, 'La orden de compra solicitada no existe.', 404);
    }

    const [items] = await pool.execute(
      `SELECT cd.id, cd.juguete_id, j.codigo_sku, j.nombre AS juguete_nombre,
              j.marca, cd.cantidad, cd.costo_unitario, cd.subtotal
       FROM compra_detalles cd
       INNER JOIN juguetes j ON cd.juguete_id = j.id
       WHERE cd.compra_id = ?`,
      [compraId]
    );

    compra.items = items;
    return exitoso(res, compra, 'Detalle de comprobante de compra recuperado.');
  } catch (err) {
    return error(res, `Error al obtener detalle de compra: ${err.message}`, 500);
  }
}

export async function registrar(req, res) {
  const proveedorId = Number(req.body?.proveedor_id || 0);
  let tipoComprobante = String(req.body?.tipo_comprobante || 'FACTURA').toUpperCase();
  const serie = String(req.body?.serie_comprobante || '').trim().toUpperCase();
  const numero = String(req.body?.numero_comprobante || '').trim();
  const fechaEmision =
    String(req.body?.fecha_emision || '').trim() || obtenerFechaHoraPeru().slice(0, 10);
  const observaciones = String(req.body?.observaciones || '').trim();
  const items = Array.isArray(req.body?.items) ? req.body.items : [];

  if (proveedorId <= 0 || !serie || !numero || items.length === 0) {
    return error(
      res,
      'Debe indicar proveedor, comprobante y al menos un producto a ingresar.',
      422
    );
  }

  if (!['FACTURA', 'BOLETA', 'GUIA_REMISION'].includes(tipoComprobante)) {
    tipoComprobante = 'FACTURA';
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let totalGravado = 0;
    const itemsProcesados = [];

    for (const item of items) {
      const jugueteId = Number(item?.juguete_id || 0);
      const cantidad = Number(item?.cantidad || 0);
      const costoUnitario = Number(item?.costo_unitario || 0);

      if (jugueteId <= 0 || cantidad <= 0 || costoUnitario <= 0) {
        throw new Error('Datos inválidos en uno de los ítems de compra.');
      }

      const [jRows] = await conn.execute(
        'SELECT id, nombre, stock_actual FROM juguetes WHERE id = ? AND activo = 1 FOR UPDATE',
        [jugueteId]
      );
      const juguete = jRows[0];

      if (!juguete) {
        throw new Error(`El juguete con ID ${jugueteId} no existe o se encuentra inactivo.`);
      }

      const subtotalLinea = Number((cantidad * costoUnitario).toFixed(2));
      totalGravado += subtotalLinea;

      itemsProcesados.push({
        juguete_id: jugueteId,
        nombre: juguete.nombre,
        cantidad,
        costo_unitario: costoUnitario,
        subtotal: subtotalLinea,
        stock_anterior: Number(juguete.stock_actual),
        stock_nuevo: Number(juguete.stock_actual) + cantidad
      });
    }

    totalGravado = Number(totalGravado.toFixed(2));
    const totalIgv = Number((totalGravado * 0.18).toFixed(2));
    const totalCompra = Number((totalGravado + totalIgv).toFixed(2));

    const [cResult] = await conn.execute(
      `INSERT INTO compras (
        proveedor_id, usuario_almacenero_id, tipo_comprobante, serie_comprobante,
        numero_comprobante, total_gravado, total_igv, total_compra, fecha_emision, observaciones
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        proveedorId,
        req.usuario.usuario_id,
        tipoComprobante,
        serie,
        numero,
        totalGravado,
        totalIgv,
        totalCompra,
        fechaEmision,
        observaciones
      ]
    );

    const compraId = Number(cResult.insertId);

    for (const item of itemsProcesados) {
      await conn.execute(
        `INSERT INTO compra_detalles (compra_id, juguete_id, cantidad, costo_unitario, subtotal)
         VALUES (?, ?, ?, ?, ?)`,
        [compraId, item.juguete_id, item.cantidad, item.costo_unitario, item.subtotal]
      );

      await conn.execute(
        'UPDATE juguetes SET stock_actual = ?, precio_compra = ? WHERE id = ?',
        [item.stock_nuevo, item.costo_unitario, item.juguete_id]
      );

      const glosa = `Ingreso por ${tipoComprobante} ${serie}-${numero}`;
      await conn.execute(
        `INSERT INTO kardex_movimientos (
          juguete_id, usuario_id, tipo_movimiento, stock_anterior,
          cantidad, stock_actual, costo_unitario, glosa_referencia
        ) VALUES (?, ?, 'ENTRADA_COMPRA', ?, ?, ?, ?, ?)`,
        [
          item.juguete_id,
          req.usuario.usuario_id,
          item.stock_anterior,
          item.cantidad,
          item.stock_nuevo,
          item.costo_unitario,
          glosa
        ]
      );
    }

    await conn.commit();

    return exitoso(
      res,
      {
        compra_id: compraId,
        serie_numero: `${serie}-${numero}`,
        total_compra: totalCompra,
        items_ingresados: itemsProcesados.length
      },
      'Abastecimiento de almacén registrado e ingresado al Kardex exitosamente.',
      201
    );
  } catch (err) {
    await conn.rollback();
    return error(res, `Error transaccional al procesar compra: ${err.message}`, 500);
  } finally {
    conn.release();
  }
}