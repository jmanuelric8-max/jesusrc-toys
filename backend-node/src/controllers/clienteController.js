import pool from '../config/database.js';
import { exitoso, error } from '../utils/response.js';

export async function listar(_req, res) {
  try {
    const query = `
      SELECT c.id AS cliente_id, c.usuario_id, c.tipo_documento, c.numero_documento,
             c.puntos_club, c.nivel_fidelidad, c.direccion_habitual, c.created_at,
             u.nombres, u.apellidos, u.email, u.telefono, u.activo, u.foto_perfil,
             (SELECT COUNT(*) FROM pedidos_ventas pv WHERE pv.cliente_id = c.id AND pv.estado_pedido != 'ANULADO') AS total_compras,
             COALESCE((SELECT SUM(pv.total_pagar) FROM pedidos_ventas pv WHERE pv.cliente_id = c.id AND pv.estado_pedido != 'ANULADO'), 0.00) AS total_gastado
      FROM clientes c
      INNER JOIN usuarios u ON c.usuario_id = u.id
      ORDER BY c.puntos_club DESC
    `;

    const [clientes] = await pool.query(query);
    const totalPuntosCirculacion = clientes.reduce((acc, c) => acc + Number(c.puntos_club || 0), 0);
    const equivalenciaSoles = Number((totalPuntosCirculacion * 0.05).toFixed(2));

    return exitoso(
      res,
      {
        total_miembros: clientes.length,
        puntos_circulacion: totalPuntosCirculacion,
        equivalencia_soles: equivalenciaSoles,
        clientes
      },
      'Directorio oficial de clientes y miembros Club.'
    );
  } catch (err) {
    return error(res, `Error al listar clientes: ${err.message}`, 500);
  }
}

export async function buscarPorDocumento(req, res) {
  try {
    const doc = String(req.query?.doc || '').trim();
    if (!doc) {
      return error(res, 'Debe indicar un número de documento de identidad.', 422);
    }

    const query = `
      SELECT c.id, c.tipo_documento, c.numero_documento, c.puntos_club, c.nivel_fidelidad,
             c.direccion_habitual, c.latitud_habitual, c.longitud_habitual,
             u.nombres, u.apellidos, u.email, u.telefono
      FROM clientes c
      INNER JOIN usuarios u ON c.usuario_id = u.id
      WHERE c.numero_documento = ? AND u.activo = 1
      LIMIT 1
    `;
    const [rows] = await pool.execute(query, [doc]);
    const cliente = rows[0];

    if (!cliente) {
      return error(res, 'Cliente no registrado en el sistema comercial.', 404);
    }

    return exitoso(res, cliente, 'Cliente identificado para facturación.');
  } catch (err) {
    return error(res, `Error al buscar cliente: ${err.message}`, 500);
  }
}

export async function ajustarPuntos(req, res) {
  const clienteId = Number(req.body?.cliente_id || 0);
  const puntosDelta = Number(req.body?.puntos_delta || 0);
  const motivo = String(req.body?.motivo || 'Bonificación de fidelidad comercial').trim();

  if (clienteId <= 0 || puntosDelta === 0 || Number.isNaN(puntosDelta)) {
    return error(res, 'Identificador de cliente y cantidad de puntos válidos requeridos.', 422);
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.execute(
      'SELECT puntos_club FROM clientes WHERE id = ? FOR UPDATE',
      [clienteId]
    );
    if (rows.length === 0) {
      await conn.rollback();
      return error(res, 'El cliente especificado no existe.', 404);
    }

    const puntosActuales = Number(rows[0].puntos_club || 0);
    const nuevosPuntos = Math.max(0, puntosActuales + puntosDelta);

    let nuevoNivel = 'ESTANDAR';
    if (nuevosPuntos >= 1000) nuevoNivel = 'PLATINUM';
    else if (nuevosPuntos >= 500) nuevoNivel = 'ORO';
    else if (nuevosPuntos >= 100) nuevoNivel = 'PLATA';

    await conn.execute('UPDATE clientes SET puntos_club = ?, nivel_fidelidad = ? WHERE id = ?', [
      nuevosPuntos,
      nuevoNivel,
      clienteId
    ]);

    await conn.commit();

    return exitoso(
      res,
      {
        cliente_id: clienteId,
        puntos_previos: puntosActuales,
        nuevos_puntos: nuevosPuntos,
        nivel_fidelidad: nuevoNivel,
        motivo
      },
      `Puntos actualizados: ${nuevosPuntos} pts (Nivel: ${nuevoNivel}).`
    );
  } catch (err) {
    await conn.rollback();
    return error(res, `Error al ajustar puntos: ${err.message}`, 500);
  } finally {
    conn.release();
  }
}