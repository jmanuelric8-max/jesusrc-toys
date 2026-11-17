import pool from '../config/database.js';
import { obtenerOCrearClienteId } from '../utils/clienteHelper.js';
import { exitoso, error } from '../utils/response.js';

export async function listarResenas(req, res) {
  try {
    const jugueteId = Number(req.query?.juguete_id || 0);
    if (jugueteId <= 0) {
      return error(res, 'Identificador de juguete obligatorio.', 422);
    }

    const query = `
      SELECT r.id, r.calificacion, r.comentario, r.created_at,
             CONCAT(u.nombres, ' ', u.apellidos, IF(ro.nombre = 'ADMINISTRADOR', ' (Administrador Oficial)', '')) AS cliente_nombre,
             ro.nombre AS autor_rol
      FROM resenas_productos r
      INNER JOIN clientes c ON r.cliente_id = c.id
      INNER JOIN usuarios u ON c.usuario_id = u.id
      INNER JOIN roles ro ON u.rol_id = ro.id
      WHERE r.juguete_id = ? AND r.estado_aprobacion = 'APROBADO'
      ORDER BY r.id DESC
    `;

    const [resenas] = await pool.execute(query, [jugueteId]);
    const promedio =
      resenas.length > 0
        ? Number(
            (
              resenas.reduce((sum, r) => sum + Number(r.calificacion || 0), 0) / resenas.length
            ).toFixed(1)
          )
        : 5.0;

    return exitoso(
      res,
      {
        promedio,
        total_opiniones: resenas.length,
        resenas
      },
      'Reseñas comerciales verificadas.'
    );
  } catch (err) {
    return error(res, `Error al listar reseñas: ${err.message}`, 500);
  }
}

export async function listarTodasResenas(_req, res) {
  try {
    const query = `
      SELECT r.id, r.calificacion, r.comentario, r.estado_aprobacion, r.created_at,
             j.id AS juguete_id, j.nombre AS juguete_nombre, j.marca, j.imagen_portada,
             CONCAT(u.nombres, ' ', u.apellidos) AS cliente_nombre,
             c.numero_documento AS cliente_documento,
             ro.nombre AS autor_rol
      FROM resenas_productos r
      INNER JOIN juguetes j ON r.juguete_id = j.id
      INNER JOIN clientes c ON r.cliente_id = c.id
      INNER JOIN usuarios u ON c.usuario_id = u.id
      INNER JOIN roles ro ON u.rol_id = ro.id
      ORDER BY r.id DESC
    `;

    const [resenas] = await pool.query(query);
    const totalAprobadas = resenas.filter((r) => r.estado_aprobacion === 'APROBADO').length;
    const promedioGeneral =
      resenas.length > 0
        ? Number(
            (
              resenas.reduce((sum, r) => sum + Number(r.calificacion || 0), 0) / resenas.length
            ).toFixed(1)
          )
        : 5.0;

    return exitoso(
      res,
      {
        total_resenas: resenas.length,
        total_aprobadas: totalAprobadas,
        promedio_general: promedioGeneral,
        resenas
      },
      'Bandeja general de auditoría y moderación de reseñas.'
    );
  } catch (err) {
    return error(res, `Error al listar reseñas para moderación: ${err.message}`, 500);
  }
}

export async function moderarResena(req, res) {
  try {
    const resenaId = Number(req.body?.resena_id || 0);
    const nuevoEstado = String(req.body?.nuevo_estado || '').trim().toUpperCase();

    if (resenaId <= 0 || !['APROBADO', 'PENDIENTE', 'RECHAZADO'].includes(nuevoEstado)) {
      return error(res, 'Identificador y estado de moderación válidos requeridos.', 422);
    }

    await pool.execute('UPDATE resenas_productos SET estado_aprobacion = ? WHERE id = ?', [
      nuevoEstado,
      resenaId
    ]);

    return exitoso(
      res,
      { resena_id: resenaId, estado: nuevoEstado },
      'Estado de moderación actualizado.'
    );
  } catch (err) {
    return error(res, `Error al moderar reseña: ${err.message}`, 500);
  }
}

export async function eliminarResena(req, res) {
  try {
    const resenaId = Number(req.body?.resena_id || 0);
    if (resenaId <= 0) {
      return error(res, 'Identificador de reseña obligatorio.', 422);
    }

    await pool.execute('DELETE FROM resenas_productos WHERE id = ?', [resenaId]);

    return exitoso(res, { resena_id: resenaId }, 'Reseña eliminada permanentemente del sistema.');
  } catch (err) {
    return error(res, `Error al eliminar reseña: ${err.message}`, 500);
  }
}

export async function crearResena(req, res) {
  try {
    const jugueteId = Number(req.body?.juguete_id || 0);
    const calificacion = Number(req.body?.calificacion ?? 5);
    const comentario = String(req.body?.comentario || '').trim();

    if (jugueteId <= 0 || calificacion < 1 || calificacion > 5 || !comentario) {
      return error(res, 'Calificación válida (1 a 5) y comentario son obligatorios.', 422);
    }

    const clienteId = await obtenerOCrearClienteId(Number(req.usuario.usuario_id));

    await pool.execute(
      `INSERT INTO resenas_productos (juguete_id, cliente_id, calificacion, comentario, estado_aprobacion)
       VALUES (?, ?, ?, ?, 'APROBADO')`,
      [jugueteId, clienteId, calificacion, comentario]
    );

    return exitoso(res, null, 'Reseña registrada con autoría verificada.', 201);
  } catch (err) {
    return error(res, `Error al crear reseña: ${err.message}`, 500);
  }
}