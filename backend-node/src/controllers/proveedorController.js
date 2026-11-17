import pool from '../config/database.js';
import { exitoso, error } from '../utils/response.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function listar(_req, res) {
  try {
    const query = `
      SELECT id, ruc, razon_social, nombre_contacto, telefono, email, direccion, activo, created_at,
             (SELECT COUNT(*) FROM compras c WHERE c.proveedor_id = p.id) AS total_compras_realizadas
      FROM proveedores p
      WHERE activo = 1
      ORDER BY razon_social ASC
    `;
    const [rows] = await pool.query(query);
    return exitoso(res, rows, 'Directorio corporativo de proveedores.');
  } catch (err) {
    return error(res, `Error al listar proveedores: ${err.message}`, 500);
  }
}

export async function crear(req, res) {
  try {
    const ruc = String(req.body?.ruc || '').trim();
    const razonSocial = String(req.body?.razon_social || '').trim();
    const nombreContacto = String(req.body?.nombre_contacto || '').trim();
    const telefono = String(req.body?.telefono || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const direccion = String(req.body?.direccion || '').trim();

    if (!/^(10|15|17|20)[0-9]{9}$/.test(ruc)) {
      return error(
        res,
        'El RUC suministrado no es válido. Debe contener exactamente 11 dígitos numéricos e iniciar con 10, 15, 17 o 20.',
        422
      );
    }

    if (!razonSocial || !nombreContacto || !telefono || !EMAIL_REGEX.test(email) || !direccion) {
      return error(res, 'Todos los datos del proveedor corporativo son de carácter obligatorio.', 422);
    }

    const [checkRows] = await pool.execute('SELECT id FROM proveedores WHERE ruc = ? LIMIT 1', [ruc]);
    if (checkRows.length > 0) {
      return error(res, 'Ya existe un proveedor registrado con el RUC suministrado.', 409);
    }

    const [result] = await pool.execute(
      `INSERT INTO proveedores (ruc, razon_social, nombre_contacto, telefono, email, direccion, activo)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [ruc, razonSocial, nombreContacto, telefono, email, direccion]
    );

    return exitoso(
      res,
      {
        id: Number(result.insertId),
        ruc,
        razon_social: razonSocial
      },
      'Proveedor registrado satisfactoriamente en el directorio oficial.',
      201
    );
  } catch (err) {
    return error(res, `Error al registrar proveedor: ${err.message}`, 500);
  }
}