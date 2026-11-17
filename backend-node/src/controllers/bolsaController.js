import pool from '../config/database.js';
import { exitoso, error } from '../utils/response.js';

export async function obtenerBolsa(req, res) {
  try {
    const query = `
      SELECT b.id AS bolsa_id, b.cantidad, j.id AS juguete_id, j.nombre,
             j.marca, j.codigo_sku, j.precio_venta, j.precio_oferta,
             j.stock_actual, j.imagen_portada,
             (COALESCE(j.precio_oferta, j.precio_venta) * b.cantidad) AS subtotal
      FROM bolsa_compras b
      INNER JOIN juguetes j ON b.juguete_id = j.id
      WHERE b.usuario_id = ? AND j.activo = 1
    `;

    const [items] = await pool.execute(query, [req.usuario.usuario_id]);
    const totalBolsa = items.reduce((sum, item) => sum + Number(item.subtotal || 0), 0);

    return exitoso(
      res,
      {
        items,
        total: Number(totalBolsa.toFixed(2))
      },
      'Bolsa de compras persistente sincronizada.'
    );
  } catch (err) {
    return error(res, `Error al obtener bolsa de compras: ${err.message}`, 500);
  }
}

export async function agregarBolsa(req, res) {
  try {
    const jugueteId = Number(req.body?.juguete_id || 0);
    const cantidad = Number(req.body?.cantidad ?? 1);
    const modo = String(req.body?.modo || 'SUMAR').trim().toUpperCase();
    const uid = Number(req.usuario.usuario_id);

    if (modo === 'VACIAR') {
      await pool.execute('DELETE FROM bolsa_compras WHERE usuario_id = ?', [uid]);
      return exitoso(res, null, 'Bolsa vaciada en el servidor.');
    }

    if (jugueteId <= 0) {
      return error(res, 'Identificador de producto requerido.', 422);
    }

    if (modo === 'ELIMINAR' || cantidad <= 0) {
      await pool.execute('DELETE FROM bolsa_compras WHERE usuario_id = ? AND juguete_id = ?', [
        uid,
        jugueteId
      ]);
      return exitoso(res, null, 'Producto removido de la bolsa.');
    }

    if (modo === 'FIJAR') {
      await pool.execute(
        `INSERT INTO bolsa_compras (usuario_id, juguete_id, cantidad)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE cantidad = ?`,
        [uid, jugueteId, cantidad, cantidad]
      );
    } else {
      await pool.execute(
        `INSERT INTO bolsa_compras (usuario_id, juguete_id, cantidad)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE cantidad = cantidad + ?`,
        [uid, jugueteId, cantidad, cantidad]
      );
    }

    return exitoso(res, null, 'Bolsa de compras sincronizada.');
  } catch (err) {
    return error(res, `Error al sincronizar bolsa: ${err.message}`, 500);
  }
}