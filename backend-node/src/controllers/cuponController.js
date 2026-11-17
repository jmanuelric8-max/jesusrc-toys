import pool from '../config/database.js';
import { exitoso, error, obtenerFechaHoraPeru } from '../utils/response.js';

export async function listar(_req, res) {
  try {
    const query = `
      SELECT id, codigo, descripcion, tipo_descuento, valor_descuento,
             consumo_minimo, limite_usos, usos_actuales, valido_desde,
             valido_hasta, activo,
             ROUND((usos_actuales / limite_usos) * 100, 1) AS porcentaje_consumido,
             (CURDATE() BETWEEN valido_desde AND valido_hasta AND activo = 1 AND usos_actuales < limite_usos) AS es_vigente
      FROM cupones
      ORDER BY id DESC
    `;
    const [rows] = await pool.query(query);
    return exitoso(res, rows, 'Directorio corporativo de cupones de promoción.');
  } catch (err) {
    return error(res, `Error al listar cupones: ${err.message}`, 500);
  }
}

export async function disponibles(_req, res) {
  try {
    const query = `
      SELECT id, codigo, descripcion, tipo_descuento, valor_descuento,
             consumo_minimo, valido_desde, valido_hasta
      FROM cupones
      WHERE activo = 1
        AND CURDATE() BETWEEN valido_desde AND valido_hasta
        AND usos_actuales < limite_usos
      ORDER BY valor_descuento DESC
    `;
    const [rows] = await pool.query(query);
    return exitoso(res, rows, 'Cupones promocionales vigentes disponibles.');
  } catch (err) {
    return error(res, `Error al listar cupones disponibles: ${err.message}`, 500);
  }
}

export async function crear(req, res) {
  try {
    const fechaHoy = obtenerFechaHoraPeru().slice(0, 10);
    const anio = fechaHoy.slice(0, 4);

    const codigo = String(req.body?.codigo || '').trim().toUpperCase();
    const descripcion = String(req.body?.descripcion || '').trim();
    let tipoDescuento = String(req.body?.tipo_descuento || 'PORCENTAJE').trim().toUpperCase();
    const valorDescuento = Number(req.body?.valor_descuento || 0);
    const consumoMinimo = Number(req.body?.consumo_minimo || 0);
    const limiteUsos = Number(req.body?.limite_usos || 100);
    const validoDesde = String(req.body?.valido_desde || fechaHoy).trim();
    const validoHasta = String(req.body?.valido_hasta || `${anio}-12-31`).trim();

    if (!codigo || !descripcion || valorDescuento <= 0 || limiteUsos <= 0) {
      return error(res, 'Complete todos los campos obligatorios del cupón promocional.', 422);
    }

    if (!['PORCENTAJE', 'MONTO_FIJO'].includes(tipoDescuento)) {
      tipoDescuento = 'PORCENTAJE';
    }

    const [checkRows] = await pool.execute('SELECT id FROM cupones WHERE codigo = ? LIMIT 1', [
      codigo
    ]);
    if (checkRows.length > 0) {
      return error(res, 'Ya existe una campaña o cupón con el código suministrado.', 409);
    }

    const [result] = await pool.execute(
      `INSERT INTO cupones (
        codigo, descripcion, tipo_descuento, valor_descuento,
        consumo_minimo, limite_usos, usos_actuales, valido_desde,
        valido_hasta, activo
      ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, 1)`,
      [
        codigo,
        descripcion,
        tipoDescuento,
        valorDescuento,
        consumoMinimo,
        limiteUsos,
        validoDesde,
        validoHasta
      ]
    );

    return exitoso(
      res,
      { id: Number(result.insertId), codigo },
      'Cupón corporativo creado y habilitado en el motor de ventas.',
      201
    );
  } catch (err) {
    return error(res, `Error al crear cupón: ${err.message}`, 500);
  }
}

export async function cambiarEstado(req, res) {
  try {
    const cuponId = Number(req.body?.cupon_id || 0);
    const activoRaw = req.body?.activo;
    const nuevoEstado =
      activoRaw === 0 || activoRaw === '0' ? 0 : activoRaw === 1 || activoRaw === '1' ? 1 : null;

    if (cuponId <= 0 || nuevoEstado === null) {
      return error(res, 'Identificador y estado del cupón requeridos.', 422);
    }

    await pool.execute('UPDATE cupones SET activo = ? WHERE id = ?', [nuevoEstado, cuponId]);

    return exitoso(
      res,
      { cupon_id: cuponId, activo: nuevoEstado },
      'Estado del cupón actualizado.'
    );
  } catch (err) {
    return error(res, `Error al cambiar estado del cupón: ${err.message}`, 500);
  }
}

export async function validar(req, res) {
  try {
    const codigo = String(req.body?.codigo || '').trim().toUpperCase();
    const montoCompra = Number(req.body?.monto_compra || 0);

    if (!codigo) {
      return error(res, 'Debe suministrar el código de cupón.', 422);
    }

    const [rows] = await pool.execute(
      `SELECT * FROM cupones
       WHERE codigo = ? AND activo = 1
         AND CURDATE() BETWEEN valido_desde AND valido_hasta
       LIMIT 1`,
      [codigo]
    );
    const cupon = rows[0];

    if (!cupon) {
      return error(res, 'El cupón ingresado no existe, caducó o no se encuentra activo.', 404);
    }

    if (Number(cupon.usos_actuales) >= Number(cupon.limite_usos)) {
      return error(res, 'El cupón ha agotado su límite máximo de canjes comerciales.', 400);
    }

    if (montoCompra < Number(cupon.consumo_minimo)) {
      const minimoFmt = Number(cupon.consumo_minimo).toFixed(2);
      return error(res, `Este cupón requiere una compra mínima de S/ ${minimoFmt}.`, 400);
    }

    let descuento = 0;
    if (cupon.tipo_descuento === 'PORCENTAJE') {
      descuento = Number(((montoCompra * Number(cupon.valor_descuento)) / 100).toFixed(2));
    } else {
      descuento = Number(Math.min(Number(cupon.valor_descuento), montoCompra).toFixed(2));
    }

    return exitoso(
      res,
      {
        cupon_id: Number(cupon.id),
        codigo: cupon.codigo,
        tipo_descuento: cupon.tipo_descuento,
        valor_descuento: Number(cupon.valor_descuento),
        descuento_soles: descuento,
        nuevo_total: Number((montoCompra - descuento).toFixed(2))
      },
      'Cupón corporativo aplicado satisfactoriamente.'
    );
  } catch (err) {
    return error(res, `Error al validar cupón: ${err.message}`, 500);
  }
}