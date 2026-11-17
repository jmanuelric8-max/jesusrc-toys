import crypto from 'crypto';
import pool from '../config/database.js';
import { subirBufferACloudinary } from '../config/cloudinary.js';
import { exitoso, error } from '../utils/response.js';

export async function listar(req, res) {
  try {
    const categoriaId = req.query?.categoria ? Number(req.query.categoria) : null;
    const marca = req.query?.marca ? String(req.query.marca).trim() : null;
    const buscar = req.query?.buscar ? String(req.query.buscar).trim() : null;
    const destacados =
      req.query?.destacados !== undefined ? Number(req.query.destacados) : null;

    const condiciones = ['j.activo = 1'];
    const parametros = [];

    if (categoriaId && categoriaId > 0) {
      condiciones.push('j.categoria_id = ?');
      parametros.push(categoriaId);
    }

    if (marca) {
      condiciones.push('j.marca = ?');
      parametros.push(marca);
    }

    if (destacados !== null && !Number.isNaN(destacados)) {
      condiciones.push('j.es_destacado = ?');
      parametros.push(destacados);
    }

    if (buscar) {
      condiciones.push(
        '(j.nombre LIKE ? OR j.marca LIKE ? OR j.codigo_barras LIKE ? OR j.codigo_sku LIKE ?)'
      );
      const patron = `%${buscar}%`;
      parametros.push(patron, patron, patron, patron);
    }

    const whereClause = condiciones.join(' AND ');

    const query = `
      SELECT j.id, j.categoria_id, c.nombre AS categoria_nombre, j.codigo_sku,
             j.codigo_barras, j.nombre, j.slug, j.descripcion, j.marca,
             j.edad_recomendada, j.precio_compra, j.precio_venta, j.precio_oferta,
             j.stock_actual, j.stock_minimo, j.imagen_portada, j.es_destacado,
             (j.stock_actual <= j.stock_minimo) AS quiebre_stock,
             COALESCE((SELECT AVG(calificacion) FROM resenas_productos r WHERE r.juguete_id = j.id AND r.estado_aprobacion = 'APROBADO'), 5.0) AS calificacion_promedio
      FROM juguetes j
      INNER JOIN categorias c ON j.categoria_id = c.id
      WHERE ${whereClause}
      ORDER BY j.id DESC
    `;

    const [rows] = await pool.execute(query, parametros);
    return exitoso(res, rows, 'Catálogo de juguetes obtenido correctamente.');
  } catch (err) {
    return error(res, `Error al listar juguetes: ${err.message}`, 500);
  }
}

export async function detalle(req, res) {
  try {
    const id = Number(req.query?.id || 0);
    const slug = String(req.query?.slug || '').trim();

    if (id <= 0 && !slug) {
      return error(res, 'Debe suministrar un ID o Slug de producto válido.', 422);
    }

    const query = `
      SELECT j.*, c.nombre AS categoria_nombre,
             (j.stock_actual <= j.stock_minimo) AS quiebre_stock
      FROM juguetes j
      INNER JOIN categorias c ON j.categoria_id = c.id
      WHERE ${id > 0 ? 'j.id = ?' : 'j.slug = ?'} AND j.activo = 1
      LIMIT 1
    `;

    const [rows] = await pool.execute(query, [id > 0 ? id : slug]);
    const juguete = rows[0];

    if (!juguete) {
      return error(res, 'El producto seleccionado no se encuentra en el catálogo.', 404);
    }

    const [relRows] = await pool.execute(
      `SELECT j.id, j.nombre, j.slug, j.marca, j.precio_venta, j.precio_oferta, j.imagen_portada, j.stock_actual
       FROM juguetes_relacionados jr
       INNER JOIN juguetes j ON jr.juguete_sugerido_id = j.id
       WHERE jr.juguete_base_id = ? AND j.activo = 1 AND j.stock_actual > 0`,
      [juguete.id]
    );

    juguete.venta_cruzada = relRows;

    return exitoso(res, juguete, 'Ficha técnica del producto cargada.');
  } catch (err) {
    return error(res, `Error al obtener detalle del juguete: ${err.message}`, 500);
  }
}

export async function alertasQuiebre(_req, res) {
  try {
    const query = `
      SELECT j.id, j.codigo_sku, j.codigo_barras, j.nombre, j.marca,
             j.stock_actual, j.stock_minimo, c.nombre AS categoria_nombre,
             (j.stock_minimo - j.stock_actual) AS unidades_deficitarias
      FROM juguetes j
      INNER JOIN categorias c ON j.categoria_id = c.id
      WHERE j.stock_actual <= j.stock_minimo AND j.activo = 1
      ORDER BY j.stock_actual ASC
    `;
    const [rows] = await pool.query(query);
    return exitoso(res, rows, 'Alertas críticas de reposición y quiebre de stock.');
  } catch (err) {
    return error(res, `Error al consultar alertas de quiebre: ${err.message}`, 500);
  }
}

export async function crear(req, res) {
  const categoriaId = Number(req.body?.categoria_id || 0);
  const codigoSku = String(req.body?.codigo_sku || '').trim();
  const codigoBarras = String(req.body?.codigo_barras || '').trim();
  const nombre = String(req.body?.nombre || '').trim();
  const marca = String(req.body?.marca || '').trim();
  const precioCompra = Number(req.body?.precio_compra || 0);
  const precioVenta = Number(req.body?.precio_venta || 0);
  const stockInicial = Number(req.body?.stock_inicial || 0);
  const stockMinimo = Number(req.body?.stock_minimo ?? 5);
  const imagenPortada = String(req.body?.imagen_portada || '').trim();
  const edadRecomendada = String(req.body?.edad_recomendada || '4+ años').trim();
  const descripcion = String(req.body?.descripcion || '').trim();

  if (
    categoriaId <= 0 ||
    !codigoSku ||
    !codigoBarras ||
    !nombre ||
    precioVenta <= 0 ||
    !imagenPortada
  ) {
    return error(res, 'Complete todos los campos obligatorios del producto, incluida la imagen.', 422);
  }

  const baseSlug = nombre
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const slug = `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [insertResult] = await conn.execute(
      `INSERT INTO juguetes (
        categoria_id, codigo_sku, codigo_barras, nombre, slug,
        descripcion, marca, edad_recomendada, precio_compra, precio_venta,
        stock_actual, stock_minimo, imagen_portada, es_destacado, activo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1)`,
      [
        categoriaId,
        codigoSku,
        codigoBarras,
        nombre,
        slug,
        descripcion,
        marca,
        edadRecomendada,
        precioCompra,
        precioVenta,
        stockInicial,
        stockMinimo,
        imagenPortada
      ]
    );

    const nuevoJugueteId = Number(insertResult.insertId);

    if (stockInicial > 0) {
      await conn.execute(
        `INSERT INTO kardex_movimientos (
          juguete_id, usuario_id, tipo_movimiento, stock_anterior,
          cantidad, stock_actual, costo_unitario, glosa_referencia
        ) VALUES (?, ?, 'AJUSTE_POSITIVO', 0, ?, ?, ?, 'Inventario inicial por registro de producto')`,
        [nuevoJugueteId, req.usuario.usuario_id, stockInicial, stockInicial, precioCompra]
      );
    }

    await conn.commit();

    return exitoso(
      res,
      {
        id: nuevoJugueteId,
        codigo_sku: codigoSku,
        nombre,
        stock: stockInicial
      },
      'Juguete incorporado al catálogo y auditado en Kardex.',
      201
    );
  } catch (err) {
    await conn.rollback();
    return error(res, `Error transaccional al registrar el juguete: ${err.message}`, 500);
  } finally {
    conn.release();
  }
}

export async function actualizar(req, res) {
  try {
    const jugueteId = Number(req.body?.id || 0);
    const categoriaId = Number(req.body?.categoria_id || 0);
    const nombre = String(req.body?.nombre || '').trim();
    const marca = String(req.body?.marca || '').trim();
    const edadRecomendada = String(req.body?.edad_recomendada || '4+ años').trim();
    const precioCompra = Number(req.body?.precio_compra || 0);
    const precioVenta = Number(req.body?.precio_venta || 0);
    const precioOfertaRaw = req.body?.precio_oferta;
    const precioOferta =
      precioOfertaRaw !== null &&
      precioOfertaRaw !== undefined &&
      precioOfertaRaw !== '' &&
      Number(precioOfertaRaw) > 0
        ? Number(precioOfertaRaw)
        : null;
    const stockMinimo = Math.max(0, Number(req.body?.stock_minimo ?? 5));
    const esDestacado = req.body?.es_destacado ? 1 : 0;
    const descripcion = String(req.body?.descripcion || '').trim();

    if (jugueteId <= 0 || categoriaId <= 0 || !nombre || !marca || precioVenta <= 0) {
      return error(
        res,
        'Complete los datos obligatorios del juguete (nombre, marca, categoría y precio de venta).',
        422
      );
    }

    if (precioOferta !== null && precioOferta >= precioVenta) {
      return error(res, 'El precio de oferta debe ser menor que el precio oficial de venta.', 422);
    }

    const [checkRows] = await pool.execute('SELECT id FROM juguetes WHERE id = ? LIMIT 1', [
      jugueteId
    ]);
    if (checkRows.length === 0) {
      return error(res, 'El juguete indicado no existe.', 404);
    }

    await pool.execute(
      `UPDATE juguetes SET
        categoria_id = ?, nombre = ?, marca = ?, edad_recomendada = ?,
        precio_compra = ?, precio_venta = ?, precio_oferta = ?,
        stock_minimo = ?, es_destacado = ?, descripcion = ?
      WHERE id = ?`,
      [
        categoriaId,
        nombre,
        marca,
        edadRecomendada,
        precioCompra,
        precioVenta,
        precioOferta,
        stockMinimo,
        esDestacado,
        descripcion,
        jugueteId
      ]
    );

    return exitoso(
      res,
      { id: jugueteId },
      `Información comercial de "${nombre}" actualizada con éxito.`
    );
  } catch (err) {
    return error(res, `Error al actualizar juguete: ${err.message}`, 500);
  }
}

export async function subirImagen(req, res) {
  try {
    if (!req.file) {
      return error(res, 'No se ha recibido ningún archivo de imagen válido.', 400);
    }

    const jugueteId = Number(req.body?.juguete_id || 0);
    const prefijo = jugueteId > 0 ? `juguete_${jugueteId}_` : 'juguete_nuevo_';
    const publicId = `${prefijo}${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

    const urlImagen = await subirBufferACloudinary(req.file.buffer, 'juguetes', publicId);

    return exitoso(res, { imagen_url: urlImagen }, 'Imagen del juguete subida a Cloudinary con éxito.');
  } catch (err) {
    return error(res, `Error al subir la imagen del juguete: ${err.message}`, 500);
  }
}

export async function actualizarImagen(req, res) {
  try {
    const jugueteId = Number(req.body?.juguete_id || 0);
    const imagenPortada = String(req.body?.imagen_portada || '').trim();

    if (jugueteId <= 0 || !imagenPortada) {
      return error(res, 'Identificador del juguete y URL de imagen son obligatorios.', 422);
    }

    let urlValida = false;
    try {
      const parsed = new URL(imagenPortada);
      urlValida = parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      urlValida = false;
    }

    if (!urlValida) {
      return error(res, 'La URL de la imagen debe ser un enlace HTTP o HTTPS válido.', 422);
    }

    const [rows] = await pool.execute('SELECT id, nombre FROM juguetes WHERE id = ? LIMIT 1', [
      jugueteId
    ]);
    const juguete = rows[0];

    if (!juguete) {
      return error(res, 'El juguete indicado no existe en el catálogo.', 404);
    }

    await pool.execute('UPDATE juguetes SET imagen_portada = ? WHERE id = ?', [
      imagenPortada,
      jugueteId
    ]);

    return exitoso(
      res,
      { juguete_id: jugueteId, imagen_portada: imagenPortada },
      `Imagen de "${juguete.nombre}" actualizada con éxito.`
    );
  } catch (err) {
    return error(res, `Error al actualizar imagen del juguete: ${err.message}`, 500);
  }
}

export async function relacionar(req, res) {
  try {
    const baseId = Number(req.body?.juguete_base_id || 0);
    const sugeridoId = Number(req.body?.juguete_sugerido_id || 0);

    if (baseId <= 0 || sugeridoId <= 0 || baseId === sugeridoId) {
      return error(res, 'Debe elegir dos juguetes distintos válidos para relacionar.', 422);
    }

    await pool.execute(
      'INSERT IGNORE INTO juguetes_relacionados (juguete_base_id, juguete_sugerido_id) VALUES (?, ?)',
      [baseId, sugeridoId]
    );

    return exitoso(
      res,
      { juguete_base_id: baseId, juguete_sugerido_id: sugeridoId },
      'Producto vinculado para venta cruzada.',
      201
    );
  } catch (err) {
    return error(res, `Error al relacionar productos: ${err.message}`, 500);
  }
}

export async function desrelacionar(req, res) {
  try {
    const baseId = Number(req.body?.juguete_base_id || 0);
    const sugeridoId = Number(req.body?.juguete_sugerido_id || 0);

    if (baseId <= 0 || sugeridoId <= 0) {
      return error(res, 'Identificadores requeridos.', 422);
    }

    await pool.execute(
      'DELETE FROM juguetes_relacionados WHERE juguete_base_id = ? AND juguete_sugerido_id = ?',
      [baseId, sugeridoId]
    );

    return exitoso(res, null, 'Vínculo de venta cruzada removido.');
  } catch (err) {
    return error(res, `Error al desvincular productos: ${err.message}`, 500);
  }
}