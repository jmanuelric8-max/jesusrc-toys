import pool from '../config/database.js';
import { exitoso, error, obtenerFechaHoraPeru } from '../utils/response.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function registrar(req, res) {
  try {
    const tipoDoc = String(req.body?.tipo_documento || 'DNI').trim().toUpperCase();
    const numDoc = String(req.body?.numero_documento || '').trim();
    const nombres = String(req.body?.consumidor_nombres || '').trim();
    const email = String(req.body?.consumidor_email || '').trim();
    const telefono = String(req.body?.consumidor_telefono || '').trim();
    const direccion = String(req.body?.consumidor_direccion || '').trim();
    const esMenor = req.body?.es_menor_edad ? 1 : 0;
    const apoderado = String(req.body?.apoderado_nombres || '').trim();
    const tipoBien = String(req.body?.tipo_bien || 'PRODUCTO').trim().toUpperCase();
    const monto = Number(req.body?.monto_reclamado || 0);
    const descBien = String(req.body?.descripcion_bien || '').trim();
    const tipoRec = String(req.body?.tipo_reclamo || 'RECLAMO').trim().toUpperCase();
    const detalle = String(req.body?.detalle_reclamacion || '').trim();
    const pedido = String(req.body?.pedido_consumidor || '').trim();

    if (!numDoc || !nombres || !EMAIL_REGEX.test(email) || !telefono || !detalle || !pedido) {
      return error(
        res,
        'Complete todos los campos legales obligatorios del formulario INDECOPI.',
        422
      );
    }

    const ahoraPeru = obtenerFechaHoraPeru();
    const year = ahoraPeru.slice(0, 4);

    const [corrRows] = await pool.execute(
      'SELECT COUNT(id) AS total FROM libro_reclamaciones WHERE codigo_correlativo LIKE ?',
      [`LR-${year}-%`]
    );
    const conteo = Number(corrRows[0]?.total || 0);
    const codigoCorrelativo = `LR-${year}-${String(conteo + 1).padStart(4, '0')}`;

    await pool.execute(
      `INSERT INTO libro_reclamaciones (
        codigo_correlativo, tipo_documento, numero_documento, consumidor_nombres,
        consumidor_email, consumidor_telefono, consumidor_direccion, es_menor_edad,
        apoderado_nombres, tipo_bien, monto_reclamado, descripcion_bien,
        tipo_reclamo, detalle_reclamacion, pedido_consumidor, estado
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'REGISTRADO')`,
      [
        codigoCorrelativo,
        tipoDoc,
        numDoc,
        nombres,
        email,
        telefono,
        direccion,
        esMenor,
        apoderado || null,
        tipoBien,
        monto,
        descBien,
        tipoRec,
        detalle,
        pedido
      ]
    );

    return exitoso(
      res,
      {
        codigo_hoja_reclamacion: codigoCorrelativo,
        fecha_registro: ahoraPeru,
        plazo_legal_respuesta: '15 días hábiles conforme a Ley INDECOPI N° 29571'
      },
      'Hoja de reclamación virtual registrada conforme a ley.',
      201
    );
  } catch (err) {
    return error(res, `Error al registrar hoja de reclamación: ${err.message}`, 500);
  }
}

export async function listar(_req, res) {
  try {
    const [rows] = await pool.query('SELECT * FROM libro_reclamaciones ORDER BY id DESC');
    return exitoso(res, rows, 'Bandeja oficial del Libro de Reclamaciones.');
  } catch (err) {
    return error(res, `Error al listar reclamaciones: ${err.message}`, 500);
  }
}

export async function consultarPorCodigo(req, res) {
  try {
    const codigo = String(req.query?.codigo || '').trim().toUpperCase();
    if (!codigo) {
      return error(res, 'Debe indicar el código de hoja de reclamación.', 422);
    }

    const [rows] = await pool.execute(
      'SELECT * FROM libro_reclamaciones WHERE codigo_correlativo = ? LIMIT 1',
      [codigo]
    );
    const hoja = rows[0];

    if (!hoja) {
      return error(res, 'No se localizó ningún expediente con el código indicado.', 404);
    }

    return exitoso(res, hoja, 'Expediente recuperado satisfactoriamente.');
  } catch (err) {
    return error(res, `Error al consultar expediente: ${err.message}`, 500);
  }
}

export async function responder(req, res) {
  try {
    const reclamacionId = Number(req.body?.reclamacion_id || 0);
    const respuesta = String(req.body?.respuesta_empresa || '').trim();

    if (reclamacionId <= 0 || !respuesta) {
      return error(res, 'El identificador del reclamo y la respuesta legal son obligatorios.', 422);
    }

    await pool.execute(
      "UPDATE libro_reclamaciones SET respuesta_empresa = ?, estado = 'ATENDIDO', fecha_respuesta = NOW() WHERE id = ?",
      [respuesta, reclamacionId]
    );

    return exitoso(
      res,
      { reclamacion_id: reclamacionId },
      'Respuesta formal emitida y registrada conforme a ley.'
    );
  } catch (err) {
    return error(res, `Error al responder reclamación: ${err.message}`, 500);
  }
}