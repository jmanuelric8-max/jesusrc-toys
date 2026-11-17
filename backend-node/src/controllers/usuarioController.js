import bcrypt from 'bcryptjs';
import pool from '../config/database.js';
import { exitoso, error } from '../utils/response.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function listar(_req, res) {
  try {
    const query = `
      SELECT u.id, u.rol_id, r.nombre AS rol_nombre, u.nombres, u.apellidos,
             u.email, u.telefono, u.activo, u.created_at,
             (SELECT COUNT(*) FROM sesiones_activas s WHERE s.usuario_id = u.id) AS total_sesiones_activas
      FROM usuarios u
      INNER JOIN roles r ON u.rol_id = r.id
      ORDER BY u.id ASC
    `;
    const [rows] = await pool.query(query);
    return exitoso(res, rows, 'Listado general de usuarios y colaboradores.');
  } catch (err) {
    return error(res, `Error al listar usuarios: ${err.message}`, 500);
  }
}

export async function listarRoles(_req, res) {
  try {
    const [rows] = await pool.query('SELECT id, nombre, descripcion FROM roles ORDER BY id ASC');
    return exitoso(res, rows, 'Catálogo oficial de roles.');
  } catch (err) {
    return error(res, `Error al listar roles: ${err.message}`, 500);
  }
}

export async function crear(req, res) {
  try {
    const rolId = Number(req.body?.rol_id || 0);
    const nombres = String(req.body?.nombres || '').trim();
    const apellidos = String(req.body?.apellidos || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const telefono = String(req.body?.telefono || '').trim();
    const password = String(req.body?.password || '');

    if (rolId <= 0 || !nombres || !apellidos || !EMAIL_REGEX.test(email) || password.length < 6) {
      return error(
        res,
        'Todos los campos son obligatorios. La contraseña debe tener al menos 6 caracteres.',
        422
      );
    }

    const [checkRows] = await pool.execute('SELECT id FROM usuarios WHERE email = ? LIMIT 1', [email]);
    if (checkRows.length > 0) {
      return error(res, 'El correo electrónico ya se encuentra registrado por otro usuario.', 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [result] = await pool.execute(
      `INSERT INTO usuarios (rol_id, nombres, apellidos, email, telefono, password_hash, activo)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [rolId, nombres, apellidos, email, telefono, passwordHash]
    );

    return exitoso(
      res,
      {
        id: Number(result.insertId),
        nombres,
        apellidos,
        email
      },
      'Colaborador registrado exitosamente en el sistema.',
      201
    );
  } catch (err) {
    return error(res, `Error al crear usuario: ${err.message}`, 500);
  }
}

export async function cambiarEstado(req, res) {
  try {
    const usuarioId = Number(req.body?.usuario_id || 0);
    const activoRaw = req.body?.activo;
    const nuevoEstado =
      activoRaw === 0 || activoRaw === '0' ? 0 : activoRaw === 1 || activoRaw === '1' ? 1 : null;

    if (usuarioId <= 0 || nuevoEstado === null) {
      return error(res, 'Parámetros incorrectos para la actualización de estado.', 422);
    }

    if (usuarioId === Number(req.usuario.usuario_id)) {
      return error(res, 'No puede suspender su propia cuenta de administrador.', 400);
    }

    if (nuevoEstado === 0) {
      await pool.execute('DELETE FROM sesiones_activas WHERE usuario_id = ?', [usuarioId]);
    }

    await pool.execute('UPDATE usuarios SET activo = ? WHERE id = ?', [nuevoEstado, usuarioId]);

    return exitoso(
      res,
      { usuario_id: usuarioId, activo: nuevoEstado },
      'Estado del colaborador actualizado correctamente.'
    );
  } catch (err) {
    return error(res, `Error al cambiar estado del usuario: ${err.message}`, 500);
  }
}