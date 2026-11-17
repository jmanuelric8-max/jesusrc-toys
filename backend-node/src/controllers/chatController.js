import pool from '../config/database.js';
import { liberarFkObsoletaChat } from '../utils/clienteHelper.js';
import { exitoso, error, obtenerFechaHoraPeru } from '../utils/response.js';

export async function contarNoLeidos(req, res) {
  try {
    const uid = Number(req.usuario.usuario_id);
    const query = `
      SELECT COUNT(cm.id) AS total_no_leidos
      FROM chat_mensajes cm
      INNER JOIN chat_conversaciones c ON cm.conversacion_id = c.id
      WHERE (c.cliente_id = ? OR c.usuario_destino_id = ?)
        AND cm.remitente_id != ?
        AND cm.leido = 0
    `;
    const [rows] = await pool.execute(query, [uid, uid, uid]);
    const total = Number(rows[0]?.total_no_leidos || 0);

    return exitoso(res, { total_no_leidos: total }, 'Conteo de mensajes sin leer.');
  } catch (err) {
    return error(res, `Error al contar mensajes sin leer: ${err.message}`, 500);
  }
}

export async function listarConversaciones(req, res) {
  try {
    const miUsuarioId = Number(req.usuario.usuario_id);
    const miRol = req.usuario.rol_nombre;

    if (miRol !== 'ADMINISTRADOR' && miUsuarioId !== 1) {
      const [checkRows] = await pool.execute(
        `SELECT id FROM chat_conversaciones
         WHERE (cliente_id = ? AND usuario_destino_id = 1)
            OR (cliente_id = 1 AND usuario_destino_id = ?)
         LIMIT 1`,
        [miUsuarioId, miUsuarioId]
      );

      if (checkRows.length === 0) {
        let insertResult;
        try {
          [insertResult] = await pool.execute(
            `INSERT INTO chat_conversaciones (cliente_id, usuario_destino_id, asunto, estado)
             VALUES (?, 1, 'Atención al Cliente Jesús RC', 'ABIERTO')`,
            [miUsuarioId]
          );
        } catch (err) {
          if (err.errno === 1452) {
            await liberarFkObsoletaChat();
            [insertResult] = await pool.execute(
              `INSERT INTO chat_conversaciones (cliente_id, usuario_destino_id, asunto, estado)
               VALUES (?, 1, 'Atención al Cliente Jesús RC', 'ABIERTO')`,
              [miUsuarioId]
            );
          } else {
            throw err;
          }
        }

        const nuevaConvId = Number(insertResult.insertId);
        const nombreCli = String(req.usuario.nombres || 'Estimado cliente').trim();

        await pool.execute(
          `INSERT INTO chat_mensajes (conversacion_id, remitente_tipo, remitente_id, mensaje, leido)
           VALUES (?, 'COLABORADOR', 1, ?, 0)`,
          [
            nuevaConvId,
            `¡Hola ${nombreCli}! Bienvenido a Jesús RC Toys. ¿En qué juguete o pedido podemos ayudarte hoy?`
          ]
        );
      }
    }

    const query = `
      SELECT c.id AS conversacion_id, c.asunto, c.estado, c.updated_at,
             IF(c.cliente_id = ?, c.usuario_destino_id, c.cliente_id) AS otro_usuario_id,
             u_otro.nombres AS contacto_nombres,
             u_otro.apellidos AS contacto_apellidos,
             u_otro.foto_perfil AS contacto_foto,
             r.nombre AS contacto_rol,
             COALESCE(cl.nivel_fidelidad, 'CLUB') AS contacto_nivel,
             (SELECT cm.mensaje FROM chat_mensajes cm WHERE cm.conversacion_id = c.id ORDER BY cm.id DESC LIMIT 1) AS ultimo_mensaje,
             (SELECT cm.created_at FROM chat_mensajes cm WHERE cm.conversacion_id = c.id ORDER BY cm.id DESC LIMIT 1) AS ultima_hora,
             (SELECT COUNT(cm.id) FROM chat_mensajes cm WHERE cm.conversacion_id = c.id AND cm.remitente_id != ? AND cm.leido = 0) AS no_leidos
      FROM chat_conversaciones c
      INNER JOIN usuarios u_otro ON u_otro.id = IF(c.cliente_id = ?, c.usuario_destino_id, c.cliente_id)
      INNER JOIN roles r ON u_otro.rol_id = r.id
      LEFT JOIN clientes cl ON u_otro.id = cl.usuario_id
      WHERE (c.cliente_id = ? OR c.usuario_destino_id = ?)
      ORDER BY COALESCE((SELECT MAX(cm2.created_at) FROM chat_mensajes cm2 WHERE cm2.conversacion_id = c.id), c.updated_at) DESC
    `;

    const [conversaciones] = await pool.execute(query, [
      miUsuarioId,
      miUsuarioId,
      miUsuarioId,
      miUsuarioId,
      miUsuarioId
    ]);

    return exitoso(res, conversaciones, 'Listado de chats privados.');
  } catch (err) {
    return error(res, `Error al listar conversaciones: ${err.message}`, 500);
  }
}

export async function listarContactos(req, res) {
  try {
    const miUsuarioId = Number(req.usuario.usuario_id);
    const query = `
      SELECT u.id AS usuario_id, u.nombres, u.apellidos, u.email, u.foto_perfil,
             r.nombre AS rol_nombre,
             COALESCE(cl.nivel_fidelidad, 'CLUB') AS nivel_fidelidad
      FROM usuarios u
      INNER JOIN roles r ON u.rol_id = r.id
      LEFT JOIN clientes cl ON u.id = cl.usuario_id
      WHERE u.activo = 1 AND u.id != ?
      ORDER BY (r.nombre = 'ADMINISTRADOR') DESC, u.nombres ASC
    `;
    const [contactos] = await pool.execute(query, [miUsuarioId]);
    return exitoso(res, contactos, 'Directorio de contactos para chat.');
  } catch (err) {
    return error(res, `Error al listar contactos: ${err.message}`, 500);
  }
}

export async function iniciarConversacion(req, res) {
  try {
    const destinatarioId = Number(req.body?.destinatario_id || 1);
    const miUsuarioId = Number(req.usuario.usuario_id);

    if (destinatarioId <= 0 || destinatarioId === miUsuarioId) {
      return error(res, 'Destinatario no válido para iniciar chat.', 422);
    }

    const [checkRows] = await pool.execute(
      `SELECT id FROM chat_conversaciones
       WHERE (cliente_id = ? AND usuario_destino_id = ?)
          OR (cliente_id = ? AND usuario_destino_id = ?)
       LIMIT 1`,
      [miUsuarioId, destinatarioId, destinatarioId, miUsuarioId]
    );

    if (checkRows[0]) {
      return exitoso(
        res,
        { conversacion_id: Number(checkRows[0].id) },
        'Conversación recuperada.'
      );
    }

    const [destRows] = await pool.execute(
      'SELECT nombres, apellidos FROM usuarios WHERE id = ? AND activo = 1 LIMIT 1',
      [destinatarioId]
    );
    const dest = destRows[0];
    if (!dest) {
      return error(res, 'El usuario destinatario no existe o está inactivo.', 404);
    }

    const asunto = `Chat con ${dest.nombres} ${dest.apellidos}`;
    let insertResult;

    try {
      [insertResult] = await pool.execute(
        "INSERT INTO chat_conversaciones (cliente_id, usuario_destino_id, asunto, estado) VALUES (?, ?, ?, 'ABIERTO')",
        [miUsuarioId, destinatarioId, asunto]
      );
    } catch (err) {
      if (err.errno === 1452) {
        await liberarFkObsoletaChat();
        [insertResult] = await pool.execute(
          "INSERT INTO chat_conversaciones (cliente_id, usuario_destino_id, asunto, estado) VALUES (?, ?, ?, 'ABIERTO')",
          [miUsuarioId, destinatarioId, asunto]
        );
      } else {
        throw err;
      }
    }

    return exitoso(
      res,
      { conversacion_id: Number(insertResult.insertId) },
      'Chat privado iniciado con éxito.',
      201
    );
  } catch (err) {
    return error(res, `Error al iniciar conversación: ${err.message}`, 500);
  }
}

export async function obtenerMensajes(req, res) {
  try {
    const convId = Number(req.query?.conversacion_id || 0);
    if (convId <= 0) {
      return error(res, 'Identificador de conversación no válido.', 422);
    }

    const [convRows] = await pool.execute(
      'SELECT cliente_id, usuario_destino_id FROM chat_conversaciones WHERE id = ? LIMIT 1',
      [convId]
    );
    const conv = convRows[0];

    if (!conv) {
      return error(res, 'La conversación solicitada no existe.', 404);
    }

    const miUsuarioId = Number(req.usuario.usuario_id);
    const esParticipante =
      req.usuario.rol_nombre === 'ADMINISTRADOR' ||
      Number(conv.cliente_id) === miUsuarioId ||
      Number(conv.usuario_destino_id) === miUsuarioId;

    if (!esParticipante) {
      return error(res, 'Acceso denegado: No participas en esta conversación privada.', 403);
    }

    await pool.execute(
      'UPDATE chat_mensajes SET leido = 1 WHERE conversacion_id = ? AND remitente_id != ? AND leido = 0',
      [convId, miUsuarioId]
    );

    const query = `
      SELECT cm.id, cm.conversacion_id, cm.remitente_tipo, cm.remitente_id,
             cm.mensaje, cm.leido, cm.created_at,
             COALESCE(CONCAT(u.nombres, ' ', u.apellidos), 'Miembro Club') AS remitente_nombre,
             u.foto_perfil,
             r.nombre AS remitente_rol,
             COALESCE(c.nivel_fidelidad, 'CLUB') AS nivel_fidelidad
      FROM chat_mensajes cm
      LEFT JOIN usuarios u ON cm.remitente_id = u.id
      LEFT JOIN roles r ON u.rol_id = r.id
      LEFT JOIN clientes c ON u.id = c.usuario_id
      WHERE cm.conversacion_id = ?
      ORDER BY cm.id ASC
    `;

    const [mensajes] = await pool.execute(query, [convId]);
    return exitoso(res, mensajes, 'Bandeja de mensajes sincronizada.');
  } catch (err) {
    return error(res, `Error al obtener mensajes: ${err.message}`, 500);
  }
}

export async function enviarMensaje(req, res) {
  try {
    const convId = Number(req.body?.conversacion_id || 0);
    const mensaje = String(req.body?.mensaje || '').trim();

    if (convId <= 0 || !mensaje) {
      return error(res, 'El contenido del mensaje y la conversación son obligatorios.', 422);
    }

    const [convRows] = await pool.execute(
      'SELECT cliente_id, usuario_destino_id FROM chat_conversaciones WHERE id = ? LIMIT 1',
      [convId]
    );
    const conv = convRows[0];

    if (!conv) {
      return error(res, 'La conversación indicada no existe.', 404);
    }

    const remitenteId = Number(req.usuario.usuario_id);
    const esParticipante =
      req.usuario.rol_nombre === 'ADMINISTRADOR' ||
      Number(conv.cliente_id) === remitenteId ||
      Number(conv.usuario_destino_id) === remitenteId;

    if (!esParticipante) {
      return error(res, 'Acceso denegado: No puedes enviar mensajes en esta conversación.', 403);
    }

    const remitenteTipo = req.usuario.rol_nombre === 'CLIENTE' ? 'CLIENTE' : 'COLABORADOR';

    const [result] = await pool.execute(
      `INSERT INTO chat_mensajes (conversacion_id, remitente_tipo, remitente_id, mensaje, leido)
       VALUES (?, ?, ?, ?, 0)`,
      [convId, remitenteTipo, remitenteId, mensaje]
    );

    return exitoso(
      res,
      {
        mensaje_id: Number(result.insertId),
        conversacion_id: convId,
        remitente_tipo: remitenteTipo,
        created_at: obtenerFechaHoraPeru()
      },
      'Mensaje despachado y sincronizado.'
    );
  } catch (err) {
    return error(res, `Error al enviar mensaje: ${err.message}`, 500);
  }
}