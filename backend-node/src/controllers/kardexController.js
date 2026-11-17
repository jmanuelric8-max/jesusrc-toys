import pool from '../config/database.js';
import { exitoso, error } from '../utils/response.js';

export async function consultar(req, res) {
  try {
    const jugueteId = req.query?.juguete_id ? Number(req.query.juguete_id) : null;
    const tipo = req.query?.tipo ? String(req.query.tipo).trim() : null;
    const desde = req.query?.desde ? String(req.query.desde).trim() : null;
    const hasta = req.query?.hasta ? String(req.query.hasta).trim() : null;

    const condiciones = ['1=1'];
    const params = [];

    if (jugueteId && jugueteId > 0) {
      condiciones.push('k.juguete_id = ?');
      params.push(jugueteId);
    }

    if (
      tipo &&
      ['ENTRADA_COMPRA', 'SALIDA_VENTA', 'AJUSTE_POSITIVO', 'AJUSTE_NEGATIVO'].includes(tipo)
    ) {
      condiciones.push('k.tipo_movimiento = ?');
      params.push(tipo);
    }

    if (desde) {
      condiciones.push('DATE(k.created_at) >= ?');
      params.push(desde);
    }

    if (hasta) {
      condiciones.push('DATE(k.created_at) <= ?');
      params.push(hasta);
    }

    const whereClause = condiciones.join(' AND ');

    const query = `
      SELECT k.id, k.tipo_movimiento, k.stock_anterior, k.cantidad, k.stock_actual,
             k.costo_unitario, k.glosa_referencia, k.created_at,
             j.id AS juguete_id, j.codigo_sku, j.nombre AS juguete_nombre, j.marca,
             CONCAT(u.nombres, ' ', u.apellidos) AS responsable_movimiento,
             r.nombre AS responsable_rol
      FROM kardex_movimientos k
      INNER JOIN juguetes j ON k.juguete_id = j.id
      INNER JOIN usuarios u ON k.usuario_id = u.id
      INNER JOIN roles r ON u.rol_id = r.id
      WHERE ${whereClause}
      ORDER BY k.id DESC
    `;

    const [rows] = await pool.execute(query, params);
    return exitoso(res, rows, 'Kardex físico y auditoría de movimientos contables.');
  } catch (err) {
    return error(res, `Error al consultar Kardex: ${err.message}`, 500);
  }
}

export async function registrarAjuste(req, res) {
  const jugueteId = Number(req.body?.juguete_id || 0);
  const tipoAjuste = String(req.body?.tipo_movimiento || 'AJUSTE_NEGATIVO')
    .trim()
    .toUpperCase();
  const cantidad = Number(req.body?.cantidad || 0);
  const glosa = String(req.body?.glosa || 'Ajuste físico de inventario').trim();

  if (jugueteId <= 0 || cantidad <= 0 || !glosa) {
    return error(
      res,
      'Identificador de juguete, cantidad positiva y motivo son obligatorios.',
      422
    );
  }

  if (!['AJUSTE_POSITIVO', 'AJUSTE_NEGATIVO'].includes(tipoAjuste)) {
    return error(
      res,
      'Tipo de ajuste no válido. Debe ser AJUSTE_POSITIVO o AJUSTE_NEGATIVO.',
      422
    );
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [jRows] = await conn.execute(
      'SELECT id, nombre, stock_actual, precio_compra FROM juguetes WHERE id = ? AND activo = 1 FOR UPDATE',
      [jugueteId]
    );
    const juguete = jRows[0];

    if (!juguete) {
      throw new Error('El juguete seleccionado no existe o está inactivo.');
    }

    const stockAnterior = Number(juguete.stock_actual);

    if (tipoAjuste === 'AJUSTE_NEGATIVO' && stockAnterior < cantidad) {
      throw new Error(
        `No puede descontar ${cantidad} unidades porque el stock actual es de solo ${stockAnterior} unidades.`
      );
    }

    const stockNuevo =
      tipoAjuste === 'AJUSTE_POSITIVO' ? stockAnterior + cantidad : stockAnterior - cantidad;

    await conn.execute('UPDATE juguetes SET stock_actual = ? WHERE id = ?', [stockNuevo, jugueteId]);

    await conn.execute(
      `INSERT INTO kardex_movimientos (
        juguete_id, usuario_id, tipo_movimiento, stock_anterior,
        cantidad, stock_actual, costo_unitario, glosa_referencia
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        jugueteId,
        req.usuario.usuario_id,
        tipoAjuste,
        stockAnterior,
        cantidad,
        stockNuevo,
        juguete.precio_compra,
        glosa
      ]
    );

    await conn.commit();

    return exitoso(
      res,
      {
        juguete_id: jugueteId,
        juguete_nombre: juguete.nombre,
        stock_anterior: stockAnterior,
        cantidad,
        stock_nuevo: stockNuevo,
        tipo_ajuste: tipoAjuste
      },
      `Ajuste de inventario registrado con éxito. Nuevo stock físico: ${stockNuevo} unidades.`
    );
  } catch (err) {
    await conn.rollback();
    return error(res, `Error al procesar ajuste de inventario: ${err.message}`, 500);
  } finally {
    conn.release();
  }
}