import pool from '../config/database.js';
import { obtenerOCrearClienteId } from '../utils/clienteHelper.js';
import { exitoso, error, obtenerFechaHoraPeru } from '../utils/response.js';

const PREMIOS_RULETA = [
  { indice: 0, texto: '+10 Puntos Club', puntos: 10 },
  { indice: 1, texto: '+25 Puntos Club', puntos: 25 },
  { indice: 2, texto: '+5 Puntos Club', puntos: 5 },
  { indice: 3, texto: '+50 Puntos Club', puntos: 50 },
  { indice: 4, texto: '+15 Puntos Club', puntos: 15 },
  { indice: 5, texto: '+100 Jackpot VIP', puntos: 100 }
];

async function asegurarTablaRuleta() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS ruleta_giros (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      cliente_id INT UNSIGNED NOT NULL,
      fecha_giro DATE NOT NULL,
      puntos_ganados INT NOT NULL DEFAULT 0,
      premio_texto VARCHAR(100) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_cliente_fecha (cliente_id, fecha_giro)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}

function calcularNivel(puntos) {
  if (puntos >= 1000) return 'PLATINUM';
  if (puntos >= 500) return 'ORO';
  if (puntos >= 100) return 'PLATA';
  return 'ESTANDAR';
}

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
    const nuevoNivel = calcularNivel(nuevosPuntos);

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

export async function estadoRuleta(req, res) {
  try {
    await asegurarTablaRuleta();
    const clienteId = await obtenerOCrearClienteId(Number(req.usuario.usuario_id));
    const fechaHoy = obtenerFechaHoraPeru().slice(0, 10);

    const [rows] = await pool.execute(
      'SELECT premio_texto, puntos_ganados FROM ruleta_giros WHERE cliente_id = ? AND fecha_giro = ? LIMIT 1',
      [clienteId, fechaHoy]
    );

    const giroHoy = rows[0] || null;

    return exitoso(
      res,
      {
        ya_giro_hoy: Boolean(giroHoy),
        premio_hoy: giroHoy?.premio_texto || null,
        puntos_hoy: giroHoy ? Number(giroHoy.puntos_ganados) : 0
      },
      'Estado de la ruleta diaria verificado.'
    );
  } catch (err) {
    return error(res, `Error al consultar estado de ruleta: ${err.message}`, 500);
  }
}

export async function girarRuleta(req, res) {
  try {
    await asegurarTablaRuleta();
  } catch (err) {
    return error(res, `Error preparando tabla de ruleta: ${err.message}`, 500);
  }

  const clienteId = await obtenerOCrearClienteId(Number(req.usuario.usuario_id));
  const fechaHoy = obtenerFechaHoraPeru().slice(0, 10);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [checkRows] = await conn.execute(
      'SELECT id FROM ruleta_giros WHERE cliente_id = ? AND fecha_giro = ? LIMIT 1 FOR UPDATE',
      [clienteId, fechaHoy]
    );

    if (checkRows.length > 0) {
      await conn.rollback();
      return error(res, 'Ya utilizaste tu giro gratis de hoy. ¡Vuelve mañana por más puntos!', 400);
    }

    // Selección ponderada del premio en servidor
    const aleatorio = Math.random() * 100;
    let premioElegido = PREMIOS_RULETA[0];
    if (aleatorio < 25) premioElegido = PREMIOS_RULETA[2]; // +5 pts (25%)
    else if (aleatorio < 55) premioElegido = PREMIOS_RULETA[0]; // +10 pts (30%)
    else if (aleatorio < 75) premioElegido = PREMIOS_RULETA[4]; // +15 pts (20%)
    else if (aleatorio < 90) premioElegido = PREMIOS_RULETA[1]; // +25 pts (15%)
    else if (aleatorio < 97) premioElegido = PREMIOS_RULETA[3]; // +50 pts (7%)
    else premioElegido = PREMIOS_RULETA[5]; // +100 pts (3%)

    const [clRows] = await conn.execute(
      'SELECT puntos_club FROM clientes WHERE id = ? FOR UPDATE',
      [clienteId]
    );
    const puntosPrevios = Number(clRows[0]?.puntos_club || 0);
    const nuevosPuntos = puntosPrevios + premioElegido.puntos;
    const nuevoNivel = calcularNivel(nuevosPuntos);

    await conn.execute('UPDATE clientes SET puntos_club = ?, nivel_fidelidad = ? WHERE id = ?', [
      nuevosPuntos,
      nuevoNivel,
      clienteId
    ]);

    await conn.execute(
      'INSERT INTO ruleta_giros (cliente_id, fecha_giro, puntos_ganados, premio_texto) VALUES (?, ?, ?, ?)',
      [clienteId, fechaHoy, premioElegido.puntos, premioElegido.texto]
    );

    await conn.commit();

    return exitoso(
      res,
      {
        indice_premio: premioElegido.indice,
        premio_texto: premioElegido.texto,
        puntos_ganados: premioElegido.puntos,
        nuevos_puntos: nuevosPuntos,
        nivel_fidelidad: nuevoNivel
      },
      `¡Felicidades! Ganaste ${premioElegido.texto}.`
    );
  } catch (err) {
    await conn.rollback();
    return error(res, `Error al girar ruleta: ${err.message}`, 500);
  } finally {
    conn.release();
  }
}