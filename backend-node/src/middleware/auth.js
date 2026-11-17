import pool from '../config/database.js';
import { error } from '../utils/response.js';

export async function autenticar(req, res, next) {
  try {
    const authHeader = req.headers['authorization'] || '';
    const coincidencias = authHeader.match(/^Bearer\s(\S+)$/i);

    if (!coincidencias) {
      return error(res, 'Acceso denegado. Cabecera de autenticación no suministrada.', 401);
    }

    const token = coincidencias[1];

    const query = `
      SELECT s.id AS sesion_id, s.token_acceso, s.tipo_dispositivo,
             u.id AS usuario_id, u.nombres, u.apellidos, u.email, u.rol_id,
             r.nombre AS rol_nombre, u.activo
      FROM sesiones_activas s
      INNER JOIN usuarios u ON s.usuario_id = u.id
      INNER JOIN roles r ON u.rol_id = r.id
      WHERE s.token_acceso = ? AND u.activo = 1
      LIMIT 1
    `;

    const [rows] = await pool.execute(query, [token]);
    const usuario = rows[0];

    if (!usuario) {
      return error(res, 'Sesión inválida, expirada o cerrada remotamente desde otro dispositivo.', 401);
    }

    await pool.execute('UPDATE sesiones_activas SET ultimo_acceso = NOW() WHERE id = ?', [
      usuario.sesion_id
    ]);

    req.usuario = usuario;
    next();
  } catch (err) {
    return error(res, `Error de autenticación: ${err.message}`, 500);
  }
}

export function autorizarRoles(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.usuario || !rolesPermitidos.includes(req.usuario.rol_nombre)) {
      return error(res, 'Acceso restringido: Su rol no posee autorizaciones para este recurso.', 403);
    }
    next();
  };
}