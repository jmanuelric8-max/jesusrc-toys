import pool from '../config/database.js';
import { exitoso, error } from '../utils/response.js';

export async function listar(_req, res) {
  try {
    const query = `
      SELECT c.id, c.nombre, c.slug, c.descripcion, c.activo, c.created_at,
             (SELECT COUNT(*) FROM juguetes j WHERE j.categoria_id = c.id AND j.activo = 1) AS total_juguetes
      FROM categorias c
      ORDER BY c.nombre ASC
    `;
    const [rows] = await pool.query(query);
    return exitoso(res, rows, 'Listado oficial de categorías comerciales.');
  } catch (err) {
    return error(res, `Error al listar categorías: ${err.message}`, 500);
  }
}

export async function crear(req, res) {
  try {
    const nombre = String(req.body?.nombre || '').trim();
    const descripcion = String(req.body?.descripcion || '').trim();

    if (!nombre) {
      return error(res, 'El nombre de la categoría es obligatorio.', 422);
    }

    const slug = nombre
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');

    const [checkRows] = await pool.execute('SELECT id FROM categorias WHERE slug = ? LIMIT 1', [slug]);
    if (checkRows.length > 0) {
      return error(res, 'Ya existe una categoría con ese nombre o slug.', 409);
    }

    const [result] = await pool.execute(
      'INSERT INTO categorias (nombre, slug, descripcion, activo) VALUES (?, ?, ?, 1)',
      [nombre, slug, descripcion]
    );

    return exitoso(
      res,
      {
        id: Number(result.insertId),
        nombre,
        slug
      },
      'Categoría comercial creada con éxito.',
      201
    );
  } catch (err) {
    return error(res, `Error al crear categoría: ${err.message}`, 500);
  }
}

export async function cambiarEstado(req, res) {
  try {
    const categoriaId = Number(req.body?.categoria_id || 0);
    const activoRaw = req.body?.activo;
    const nuevoEstado =
      activoRaw === 0 || activoRaw === '0' ? 0 : activoRaw === 1 || activoRaw === '1' ? 1 : null;

    if (categoriaId <= 0 || nuevoEstado === null) {
      return error(res, 'Parámetros de categoría no válidos.', 422);
    }

    await pool.execute('UPDATE categorias SET activo = ? WHERE id = ?', [nuevoEstado, categoriaId]);

    return exitoso(
      res,
      { categoria_id: categoriaId, activo: nuevoEstado },
      'Estado de la categoría actualizado.'
    );
  } catch (err) {
    return error(res, `Error al cambiar estado de categoría: ${err.message}`, 500);
  }
}