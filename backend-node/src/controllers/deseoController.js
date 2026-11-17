import pool from '../config/database.js';
import { obtenerOCrearClienteId } from '../utils/clienteHelper.js';
import { exitoso, error } from '../utils/response.js';

export async function obtenerDeseos(req, res) {
  try {
    const [clRows] = await pool.execute('SELECT id FROM clientes WHERE usuario_id = ? LIMIT 1', [
      req.usuario.usuario_id
    ]);
    const clienteId = clRows[0]?.id;

    if (!clienteId) {
      return exitoso(res, [], 'Lista de deseos vacía.');
    }

    const query = `
      SELECT ld.id AS deseo_id, ld.created_at, j.id AS juguete_id, j.nombre,
             j.marca, j.codigo_sku, j.precio_venta, j.precio_oferta,
             j.stock_actual, j.stock_minimo, j.imagen_portada
      FROM lista_deseos ld
      INNER JOIN juguetes j ON ld.juguete_id = j.id
      WHERE ld.cliente_id = ? AND j.activo = 1
      ORDER BY ld.id DESC
    `;

    const [deseos] = await pool.execute(query, [clienteId]);
    return exitoso(res, deseos, 'Lista de deseos recuperada.');
  } catch (err) {
    return error(res, `Error al obtener lista de deseos: ${err.message}`, 500);
  }
}

export async function toggleDeseo(req, res) {
  try {
    const jugueteId = Number(req.body?.juguete_id || 0);
    if (jugueteId <= 0) {
      return error(res, 'Identificador de juguete no válido.', 422);
    }

    const clienteId = await obtenerOCrearClienteId(Number(req.usuario.usuario_id));

    const [checkRows] = await pool.execute(
      'SELECT id FROM lista_deseos WHERE cliente_id = ? AND juguete_id = ?',
      [clienteId, jugueteId]
    );

    if (checkRows.length > 0) {
      await pool.execute('DELETE FROM lista_deseos WHERE cliente_id = ? AND juguete_id = ?', [
        clienteId,
        jugueteId
      ]);
      return exitoso(res, { en_lista: false }, 'Producto removido de tu lista de deseos.');
    }

    await pool.execute('INSERT INTO lista_deseos (cliente_id, juguete_id) VALUES (?, ?)', [
      clienteId,
      jugueteId
    ]);
    return exitoso(res, { en_lista: true }, 'Producto guardado en tu lista de deseos.');
  } catch (err) {
    return error(res, `Error al actualizar lista de deseos: ${err.message}`, 500);
  }
}

export async function reporteDemandaPredictiva(_req, res) {
  try {
    const query = `
      SELECT j.id, j.nombre, j.marca, j.codigo_sku, j.stock_actual, j.stock_minimo,
             j.precio_venta, j.imagen_portada,
             COUNT(ld.id) AS total_interesados,
             (COUNT(ld.id) * j.precio_venta) AS potencial_ventas_estimado,
             CASE
               WHEN COUNT(ld.id) >= j.stock_actual THEN 'CRITICO'
               WHEN COUNT(ld.id) >= (j.stock_actual * 0.5) THEN 'MODERADO'
               ELSE 'ESTABLE'
             END AS semaforo_demanda
      FROM juguetes j
      LEFT JOIN lista_deseos ld ON j.id = ld.juguete_id
      WHERE j.activo = 1
      GROUP BY j.id
      ORDER BY total_interesados DESC, j.stock_actual ASC
    `;
    const [analisis] = await pool.query(query);
    return exitoso(res, analisis, 'Análisis de demanda predictiva consolidado.');
  } catch (err) {
    return error(res, `Error al generar demanda predictiva: ${err.message}`, 500);
  }
}