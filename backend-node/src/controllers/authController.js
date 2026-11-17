import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import pool from '../config/database.js';
import { subirBufferACloudinary } from '../config/cloudinary.js';
import { exitoso, error, obtenerFechaHoraPeru } from '../utils/response.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function obtenerIpCliente(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded && typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || '127.0.0.1';
}

export async function login(req, res) {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    let tipoDispositivo = String(req.body?.tipo_dispositivo || 'WEB').toUpperCase();
    const nombreDispositivo = String(req.body?.nombre_dispositivo || 'Navegador Web').trim();

    if (!EMAIL_REGEX.test(email) || !password) {
      return error(res, 'Debe suministrar un correo electrónico válido y su contraseña.', 422);
    }

    if (!['WEB', 'ANDROID'].includes(tipoDispositivo)) {
      tipoDispositivo = 'WEB';
    }

    const query = `
      SELECT u.id, u.rol_id, u.nombres, u.apellidos, u.email, u.telefono, u.foto_perfil,
             u.password_hash, u.activo, r.nombre AS rol_nombre, c.id AS cliente_id,
             COALESCE(c.puntos_club, 150) AS puntos_club,
             COALESCE(c.nivel_fidelidad, 'PLATINUM') AS nivel_fidelidad,
             c.direccion_habitual
      FROM usuarios u
      INNER JOIN roles r ON u.rol_id = r.id
      LEFT JOIN clientes c ON u.id = c.usuario_id
      WHERE u.email = ?
      LIMIT 1
    `;

    const [rows] = await pool.execute(query, [email]);
    const usuario = rows[0];

    if (!usuario) {
      return error(res, 'Credenciales de acceso incorrectas. Verifique su correo o contraseña.', 401);
    }

    const hashCompatible = String(usuario.password_hash).replace(/^\$2y\$/, '$2a$');
    const claveValida = await bcrypt.compare(password, hashCompatible);

    if (!claveValida) {
      return error(res, 'Credenciales de acceso incorrectas. Verifique su correo o contraseña.', 401);
    }

    if (Number(usuario.activo) !== 1) {
      return error(res, 'Su cuenta se encuentra inactiva. Contacte a la gerencia de sistemas.', 403);
    }

    const token = crypto.randomBytes(32).toString('hex');
    const ip = obtenerIpCliente(req);

    const [insertResult] = await pool.execute(
      `INSERT INTO sesiones_activas (usuario_id, token_acceso, tipo_dispositivo, nombre_dispositivo, direccion_ip)
       VALUES (?, ?, ?, ?, ?)`,
      [usuario.id, token, tipoDispositivo, nombreDispositivo, ip]
    );

    delete usuario.password_hash;

    return exitoso(
      res,
      {
        token,
        id_sesion: Number(insertResult.insertId),
        usuario,
        fecha_conexion: obtenerFechaHoraPeru()
      },
      'Autenticación exitosa. Bienvenido a Jesús RC Toys.'
    );
  } catch (err) {
    return error(res, `Error al iniciar sesión: ${err.message}`, 500);
  }
}

export async function registroCliente(req, res) {
  const nombres = String(req.body?.nombres || '').trim();
  const apellidos = String(req.body?.apellidos || '').trim();
  const dni = String(req.body?.numero_documento || '').trim();
  const telefono = String(req.body?.telefono || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const foto = req.body?.foto_perfil ? String(req.body.foto_perfil).trim() : null;
  const tipoDispositivo = req.body?.tipo_dispositivo === 'WEB' ? 'WEB' : 'ANDROID';
  const nombreDispositivo =
    tipoDispositivo === 'WEB' ? 'Navegador Web' : 'Dispositivo Móvil Android';

  if (!nombres || !apellidos || !EMAIL_REGEX.test(email) || password.length < 6) {
    return error(
      res,
      'Complete todos los campos obligatorios. La contraseña debe tener al menos 6 caracteres.',
      422
    );
  }

  if (!/^[0-9]{8}$/.test(dni)) {
    return error(res, 'El DNI debe contener exactamente 8 dígitos numéricos válidos en el Perú.', 422);
  }

  const conn = await pool.getConnection();
  try {
    const [mailRows] = await conn.execute('SELECT id FROM usuarios WHERE email = ? LIMIT 1', [email]);
    if (mailRows.length > 0) {
      return error(res, 'El correo electrónico ya se encuentra registrado por otro usuario.', 409);
    }

    const [dniRows] = await conn.execute(
      'SELECT id FROM clientes WHERE numero_documento = ? LIMIT 1',
      [dni]
    );
    if (dniRows.length > 0) {
      return error(res, 'El DNI ingresado ya se encuentra registrado en el programa Club.', 409);
    }

    await conn.beginTransaction();

    const passwordHash = await bcrypt.hash(password, 10);

    const [uResult] = await conn.execute(
      `INSERT INTO usuarios (rol_id, nombres, apellidos, email, telefono, foto_perfil, password_hash, activo)
       VALUES (4, ?, ?, ?, ?, ?, ?, 1)`,
      [nombres, apellidos, email, telefono, foto, passwordHash]
    );
    const nuevoUsuarioId = Number(uResult.insertId);

    const [cResult] = await conn.execute(
      `INSERT INTO clientes (usuario_id, tipo_documento, numero_documento, puntos_club, nivel_fidelidad)
       VALUES (?, 'DNI', ?, 50, 'ESTANDAR')`,
      [nuevoUsuarioId, dni]
    );
    const nuevoClienteId = Number(cResult.insertId);

    const token = crypto.randomBytes(32).toString('hex');
    const ip = obtenerIpCliente(req);
    const [sResult] = await conn.execute(
      `INSERT INTO sesiones_activas (usuario_id, token_acceso, tipo_dispositivo, nombre_dispositivo, direccion_ip)
       VALUES (?, ?, ?, ?, ?)`,
      [nuevoUsuarioId, token, tipoDispositivo, nombreDispositivo, ip]
    );
    const nuevaSesionId = Number(sResult.insertId);

    const [chatResult] = await conn.execute(
      `INSERT INTO chat_conversaciones (cliente_id, usuario_destino_id, asunto, estado)
       VALUES (?, 1, 'Atención al Cliente Jesús RC', 'ABIERTO')`,
      [nuevoUsuarioId]
    );
    const nuevaConversacionId = Number(chatResult.insertId);

    await conn.execute(
      `INSERT INTO chat_mensajes (conversacion_id, remitente_tipo, remitente_id, mensaje, leido)
       VALUES (?, 'COLABORADOR', 1, ?, 0)`,
      [
        nuevaConversacionId,
        `¡Hola ${nombres}! Te damos la bienvenida a Jesús RC Toys. ¿En qué juguete o pedido podemos ayudarte hoy?`
      ]
    );

    await conn.commit();

    return exitoso(
      res,
      {
        token,
        id_sesion: nuevaSesionId,
        usuario: {
          id: nuevoUsuarioId,
          rol_id: 4,
          rol_nombre: 'CLIENTE',
          nombres,
          apellidos,
          email,
          telefono,
          foto_perfil: foto,
          cliente_id: nuevoClienteId,
          puntos_club: 50,
          nivel_fidelidad: 'ESTANDAR',
          direccion_habitual: null
        }
      },
      '¡Registro exitoso! Bienvenido al Club Jesús RC Toys. Has recibido 50 Puntos de regalo.',
      201
    );
  } catch (err) {
    await conn.rollback();
    return error(res, `Error crítico al procesar registro: ${err.message}`, 500);
  } finally {
    conn.release();
  }
}

export async function perfil(req, res) {
  try {
    const query = `
      SELECT u.id, u.rol_id, u.nombres, u.apellidos, u.email, u.telefono, u.foto_perfil,
             r.nombre AS rol_nombre, c.id AS cliente_id,
             COALESCE(c.puntos_club, 150) AS puntos_club,
             COALESCE(c.nivel_fidelidad, 'PLATINUM') AS nivel_fidelidad,
             c.tipo_documento, c.numero_documento, c.direccion_habitual
      FROM usuarios u
      INNER JOIN roles r ON u.rol_id = r.id
      LEFT JOIN clientes c ON u.id = c.usuario_id
      WHERE u.id = ?
      LIMIT 1
    `;
    const [rows] = await pool.execute(query, [req.usuario.usuario_id]);
    return exitoso(res, rows[0] || null, 'Perfil de usuario obtenido con éxito.');
  } catch (err) {
    return error(res, `Error al obtener perfil: ${err.message}`, 500);
  }
}

export async function actualizarPerfil(req, res) {
  try {
    const nombres = String(req.body?.nombres || '').trim();
    const apellidos = String(req.body?.apellidos || '').trim();
    const telefono = String(req.body?.telefono || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const foto = req.body?.foto_perfil ? String(req.body.foto_perfil).trim() : null;
    const nuevaClave = String(req.body?.nueva_password || '');
    const claveActual = String(req.body?.password_actual || '');
    const uid = req.usuario.usuario_id;

    if (!nombres || !apellidos || !EMAIL_REGEX.test(email)) {
      return error(res, 'Nombres, apellidos y correo electrónico son obligatorios.', 422);
    }

    const [mailRows] = await pool.execute(
      'SELECT id FROM usuarios WHERE email = ? AND id != ? LIMIT 1',
      [email, uid]
    );
    if (mailRows.length > 0) {
      return error(res, 'El correo electrónico ya se encuentra en uso por otra cuenta.', 409);
    }

    let sqlPass = '';
    const params = [nombres, apellidos, email, telefono, foto];

    if (nuevaClave) {
      if (nuevaClave.length < 6) {
        return error(res, 'La nueva contraseña debe tener un mínimo de 6 caracteres.', 422);
      }

      const [passRows] = await pool.execute(
        'SELECT password_hash FROM usuarios WHERE id = ? LIMIT 1',
        [uid]
      );
      const hashActual = String(passRows[0]?.password_hash || '').replace(/^\$2y\$/, '$2a$');
      const claveCorrecta = await bcrypt.compare(claveActual, hashActual);

      if (!claveCorrecta) {
        return error(res, 'La contraseña actual ingresada es incorrecta.', 400);
      }

      sqlPass = ', password_hash = ?';
      params.push(await bcrypt.hash(nuevaClave, 10));
    }

    params.push(uid);

    await pool.execute(
      `UPDATE usuarios SET nombres = ?, apellidos = ?, email = ?, telefono = ?, foto_perfil = ?${sqlPass} WHERE id = ?`,
      params
    );

    if (Object.prototype.hasOwnProperty.call(req.body || {}, 'direccion_habitual')) {
      const dirHabitual = req.body.direccion_habitual
        ? String(req.body.direccion_habitual).trim()
        : null;
      await pool.execute('UPDATE clientes SET direccion_habitual = ? WHERE usuario_id = ?', [
        dirHabitual,
        uid
      ]);
    }

    const [fullRows] = await pool.execute(
      `SELECT u.id, u.rol_id, u.nombres, u.apellidos, u.email, u.telefono, u.foto_perfil,
              r.nombre AS rol_nombre, c.id AS cliente_id,
              COALESCE(c.puntos_club, 150) AS puntos_club,
              COALESCE(c.nivel_fidelidad, 'PLATINUM') AS nivel_fidelidad,
              c.direccion_habitual
       FROM usuarios u
       INNER JOIN roles r ON u.rol_id = r.id
       LEFT JOIN clientes c ON u.id = c.usuario_id
       WHERE u.id = ?
       LIMIT 1`,
      [uid]
    );

    return exitoso(res, fullRows[0], '¡Perfil de usuario actualizado exitosamente!');
  } catch (err) {
    return error(res, `Error al actualizar perfil: ${err.message}`, 500);
  }
}

export async function subirFotoPerfil(req, res) {
  try {
    if (!req.file) {
      return error(res, 'No se ha recibido ningún archivo de imagen válido.', 400);
    }

    const uid = req.usuario.usuario_id;
    const publicId = `avatar_${uid}_${Date.now()}`;
    const urlFoto = await subirBufferACloudinary(req.file.buffer, 'perfiles', publicId);

    await pool.execute('UPDATE usuarios SET foto_perfil = ? WHERE id = ?', [urlFoto, uid]);

    return exitoso(res, { foto_url: urlFoto }, '¡Foto de perfil subida y actualizada con éxito!');
  } catch (err) {
    return error(res, `Ocurrió un error al subir la imagen: ${err.message}`, 500);
  }
}

export async function listarSesiones(req, res) {
  try {
    const query = `
      SELECT id, tipo_dispositivo, nombre_dispositivo, direccion_ip, ultimo_acceso, creado_el,
             (token_acceso = ?) AS es_sesion_actual
      FROM sesiones_activas
      WHERE usuario_id = ?
      ORDER BY creado_el DESC
    `;
    const [rows] = await pool.execute(query, [req.usuario.token_acceso, req.usuario.usuario_id]);
    return exitoso(res, rows, 'Listado de sesiones activas del usuario.');
  } catch (err) {
    return error(res, `Error al listar sesiones: ${err.message}`, 500);
  }
}

export async function cerrarSesion(req, res) {
  try {
    await pool.execute('DELETE FROM sesiones_activas WHERE token_acceso = ?', [
      req.usuario.token_acceso
    ]);
    return exitoso(res, null, 'Sesión finalizada correctamente.');
  } catch (err) {
    return error(res, `Error al cerrar sesión: ${err.message}`, 500);
  }
}

export async function expulsarSesion(req, res) {
  try {
    const sesionId = Number(req.body?.sesion_id || 0);
    if (sesionId <= 0) {
      return error(res, 'Identificador de sesión inválido.', 422);
    }

    const [result] = await pool.execute(
      'DELETE FROM sesiones_activas WHERE id = ? AND usuario_id = ?',
      [sesionId, req.usuario.usuario_id]
    );

    if (result.affectedRows === 0) {
      return error(res, 'La sesión especificada no existe o ya fue finalizada.', 404);
    }

    return exitoso(res, null, 'El dispositivo remoto fue desvinculado y expulsado exitosamente.');
  } catch (err) {
    return error(res, `Error al expulsar sesión: ${err.message}`, 500);
  }
}