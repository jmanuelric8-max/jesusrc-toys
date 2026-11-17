import pool from '../config/database.js';
import { exitoso, error } from '../utils/response.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function obtener(_req, res) {
  try {
    const query = `
      SELECT id, ruc, razon_social, nombre_comercial, direccion_fiscal,
             departamento, provincia, distrito, latitud_almacen, longitud_almacen,
             telefono_contacto, correo_contacto, costo_flete_base, costo_flete_km,
             puntos_por_sol, soles_por_punto, updated_at
      FROM configuracion_empresa
      WHERE id = 1
      LIMIT 1
    `;
    const [rows] = await pool.query(query);
    return exitoso(res, rows[0] || null, 'Parámetros dinámicos corporativos.');
  } catch (err) {
    return error(res, `Error al obtener configuración de empresa: ${err.message}`, 500);
  }
}

export async function actualizar(req, res) {
  try {
    const nombreComercial = String(req.body?.nombre_comercial || '').trim();
    const razonSocial = String(req.body?.razon_social || '').trim();
    const telefono = String(req.body?.telefono_contacto || '').trim();
    const correo = String(req.body?.correo_contacto || '').trim();
    const direccion = String(req.body?.direccion_fiscal || '').trim();
    const fleteBase = Number(req.body?.costo_flete_base ?? 5.0);
    const fleteKm = Number(req.body?.costo_flete_km ?? 1.5);

    if (!nombreComercial || !razonSocial || !EMAIL_REGEX.test(correo)) {
      return error(res, 'Los datos corporativos principales son obligatorios.', 422);
    }

    await pool.execute(
      `UPDATE configuracion_empresa
       SET nombre_comercial = ?, razon_social = ?, telefono_contacto = ?,
           correo_contacto = ?, direccion_fiscal = ?, costo_flete_base = ?,
           costo_flete_km = ?
       WHERE id = 1`,
      [nombreComercial, razonSocial, telefono, correo, direccion, fleteBase, fleteKm]
    );

    return exitoso(
      res,
      null,
      'Identidad corporativa y tarifas logísticas actualizadas en caliente.'
    );
  } catch (err) {
    return error(res, `Error al actualizar configuración: ${err.message}`, 500);
  }
}