import crypto from 'crypto';
import pool from '../config/database.js';
import { subirBufferACloudinary } from '../config/cloudinary.js';
import { exitoso, error, obtenerFechaHoraPeru } from '../utils/response.js';

export async function listarVentas(_req, res) {
  try {
    const query = `
      SELECT pv.id AS pedido_id, pv.codigo_pedido, pv.tipo_comprobante,
             pv.serie_comprobante, pv.correlativo_comprobante,
             CONCAT(pv.serie_comprobante, '-', pv.correlativo_comprobante) AS comprobante,
             pv.canal_venta, pv.subtotal_gravado, pv.total_igv, pv.descuento_cupon,
             pv.descuento_puntos, pv.costo_flete, pv.total_pagar, pv.puntos_ganados,
             pv.metodo_pago, pv.numero_operacion_banco, pv.voucher_bancario_url, pv.pago_conciliado,
             pv.estado_pedido, pv.created_at,
             COALESCE(CONCAT(u_cli.nombres, ' ', u_cli.apellidos), 'CLIENTE VARIOS') AS cliente_nombre,
             COALESCE(c.numero_documento, '00000000') AS cliente_documento,
             CONCAT(u_caj.nombres, ' ', u_caj.apellidos) AS cajero_nombre,
             (SELECT COUNT(*) FROM pedido_detalles pd WHERE pd.pedido_id = pv.id) AS total_items,
             (SELECT GROUP_CONCAT(CONCAT(pd.cantidad, 'x ', pd.nombre_juguete) SEPARATOR ', ')
              FROM pedido_detalles pd WHERE pd.pedido_id = pv.id) AS resumen_items
      FROM pedidos_ventas pv
      LEFT JOIN clientes c ON pv.cliente_id = c.id
      LEFT JOIN usuarios u_cli ON c.usuario_id = u_cli.id
      LEFT JOIN usuarios u_caj ON pv.usuario_cajero_id = u_caj.id
      ORDER BY pv.id DESC
    `;
    const [rows] = await pool.query(query);
    return exitoso(res, rows, 'Bandeja general de facturación y comprobantes.');
  } catch (err) {
    return error(res, `Error al listar ventas: ${err.message}`, 500);
  }
}

export async function anularVenta(req, res) {
  const pedidoId = Number(req.body?.pedido_id || 0);
  const motivo = String(
    req.body?.motivo || 'Devolución de mercadería / Error de facturación'
  ).trim();

  if (pedidoId <= 0) {
    return error(res, 'Identificador de comprobante de venta no válido.', 422);
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [vRows] = await conn.execute(
      'SELECT id, serie_comprobante, correlativo_comprobante, estado_pedido FROM pedidos_ventas WHERE id = ? FOR UPDATE',
      [pedidoId]
    );
    const venta = vRows[0];

    if (!venta) {
      throw new Error('El comprobante solicitado no existe.');
    }

    if (venta.estado_pedido === 'ANULADO') {
      throw new Error('Este comprobante ya se encuentra formalmente anulado.');
    }

    const comprobanteRef = `${venta.serie_comprobante}-${venta.correlativo_comprobante}`;

    const [detalles] = await conn.execute(
      'SELECT juguete_id, cantidad, precio_unitario FROM pedido_detalles WHERE pedido_id = ?',
      [pedidoId]
    );

    for (const det of detalles) {
      const [jRows] = await conn.execute(
        'SELECT stock_actual, precio_compra FROM juguetes WHERE id = ? FOR UPDATE',
        [det.juguete_id]
      );
      const jData = jRows[0] || {};
      const stockAnt = Number(jData.stock_actual || 0);
      const cantRestaurar = Number(det.cantidad || 0);
      const stockNuevo = stockAnt + cantRestaurar;

      await conn.execute('UPDATE juguetes SET stock_actual = stock_actual + ? WHERE id = ?', [
        cantRestaurar,
        det.juguete_id
      ]);

      await conn.execute(
        `INSERT INTO kardex_movimientos (
          juguete_id, usuario_id, tipo_movimiento, stock_anterior,
          cantidad, stock_actual, costo_unitario, glosa_referencia
        ) VALUES (?, ?, 'AJUSTE_POSITIVO', ?, ?, ?, ?, ?)`,
        [
          det.juguete_id,
          req.usuario.usuario_id,
          stockAnt,
          cantRestaurar,
          stockNuevo,
          jData.precio_compra ?? det.precio_unitario,
          `Anulación de comprobante ${comprobanteRef}: ${motivo}`
        ]
      );
    }

    await conn.execute("UPDATE pedidos_ventas SET estado_pedido = 'ANULADO' WHERE id = ?", [
      pedidoId
    ]);

    await conn.execute(
      "UPDATE despachos_logistica SET estado_envio = 'NO_ENTREGADO', observaciones = 'Pedido anulado' WHERE pedido_id = ?",
      [pedidoId]
    );

    await conn.commit();

    return exitoso(
      res,
      { pedido_id: pedidoId, comprobante: comprobanteRef, estado: 'ANULADO' },
      `Comprobante ${comprobanteRef} anulado exitosamente. Stock físico reingresado y auditado en Kardex.`
    );
  } catch (err) {
    await conn.rollback();
    return error(res, `Error crítico al anular venta: ${err.message}`, 500);
  } finally {
    conn.release();
  }
}

export async function subirVoucher(req, res) {
  try {
    if (!req.file) {
      return error(res, 'No se ha recibido ninguna imagen de voucher válida.', 400);
    }

    const publicId = `voucher_${req.usuario.usuario_id}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const urlVoucher = await subirBufferACloudinary(req.file.buffer, 'vouchers', publicId);

    return exitoso(res, { voucher_url: urlVoucher }, 'Captura de voucher subida a Cloudinary con éxito.');
  } catch (err) {
    return error(res, `No se pudo guardar el voucher: ${err.message}`, 500);
  }
}

export async function crear(req, res) {
  const canalVenta = String(req.body?.canal_venta || 'POS').trim().toUpperCase();
  if (!['POS', 'WEB', 'MOVIL'].includes(canalVenta)) {
    return error(res, 'Canal de venta no reconocido.', 422);
  }

  const usuarioCajeroId = Number(req.usuario.usuario_id);

  if (canalVenta === 'POS' && !['ADMINISTRADOR', 'CAJERO'].includes(req.usuario.rol_nombre)) {
    return error(res, 'Acceso restringido: Su rol no posee autorizaciones para emitir en POS.', 403);
  }

  const tipoComprobante = String(req.body?.tipo_comprobante || 'BOLETA').toUpperCase();
  const metodoPago = String(req.body?.metodo_pago || 'YAPE').toUpperCase();
  const numeroOperacion = String(req.body?.numero_operacion || '').trim();
  const voucherUrl = String(req.body?.voucher_url || '').trim();
  const cuponCodigo = String(req.body?.cupon_codigo || '').trim().toUpperCase();
  let canjearPuntos = Number(req.body?.canjear_puntos || 0);
  const despacho = req.body?.despacho || null;
  const items = Array.isArray(req.body?.items) ? req.body.items : [];

  if (items.length === 0) {
    return error(res, 'La venta debe incluir al menos un producto.', 422);
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let clienteId = null;
    if (canalVenta === 'POS') {
      if (req.body?.cliente_id && Number(req.body.cliente_id) > 0) {
        clienteId = Number(req.body.cliente_id);
      }
    } else {
      const [clRows] = await conn.execute('SELECT id FROM clientes WHERE usuario_id = ? LIMIT 1', [
        usuarioCajeroId
      ]);
      if (clRows[0]?.id) {
        clienteId = Number(clRows[0].id);
      } else {
        const [insCl] = await conn.execute(
          `INSERT INTO clientes (usuario_id, tipo_documento, numero_documento, puntos_club, nivel_fidelidad)
           VALUES (?, 'DNI', CONCAT('USR-', LPAD(?, 6, '0')), 0, 'ESTANDAR')`,
          [usuarioCajeroId, usuarioCajeroId]
        );
        clienteId = Number(insCl.insertId);
      }
    }

    const [empRows] = await conn.query('SELECT * FROM configuracion_empresa LIMIT 1');
    const empresa = empRows[0] || { puntos_por_sol: 1, soles_por_punto: 0.05 };
    const puntosPorSol = Number(empresa.puntos_por_sol || 1);
    const solesPorPunto = Number(empresa.soles_por_punto || 0.05);

    let subtotalVenta = 0;
    const itemsValidados = [];

    for (const item of items) {
      const jugueteId = Number(item?.juguete_id || 0);
      const cantidad = Number(item?.cantidad || 0);

      if (jugueteId <= 0 || cantidad <= 0) {
        throw new Error('Ítem de venta con formato de cantidad no válido.');
      }

      const [jRows] = await conn.execute(
        'SELECT id, nombre, precio_venta, precio_oferta, stock_actual FROM juguetes WHERE id = ? AND activo = 1 FOR UPDATE',
        [jugueteId]
      );
      const juguete = jRows[0];

      if (!juguete) {
        throw new Error(`El juguete con ID ${jugueteId} no existe en el catálogo.`);
      }

      if (Number(juguete.stock_actual) < cantidad) {
        throw new Error(
          `Stock insuficiente para '${juguete.nombre}'. Disponible: ${juguete.stock_actual}.`
        );
      }

      const precioFinal =
        juguete.precio_oferta !== null && Number(juguete.precio_oferta) > 0
          ? Number(juguete.precio_oferta)
          : Number(juguete.precio_venta);

      const subtotalLinea = Number((precioFinal * cantidad).toFixed(2));
      subtotalVenta += subtotalLinea;

      itemsValidados.push({
        juguete_id: jugueteId,
        nombre: juguete.nombre,
        precio_unit: precioFinal,
        cantidad,
        subtotal: subtotalLinea,
        stock_anterior: Number(juguete.stock_actual),
        stock_nuevo: Number(juguete.stock_actual) - cantidad
      });
    }

    let descuentoCupon = 0;
    if (cuponCodigo) {
      const [cRows] = await conn.execute(
        'SELECT * FROM cupones WHERE codigo = ? AND activo = 1 AND CURDATE() BETWEEN valido_desde AND valido_hasta FOR UPDATE',
        [cuponCodigo]
      );
      const cup = cRows[0];

      if (
        cup &&
        Number(cup.usos_actuales) < Number(cup.limite_usos) &&
        subtotalVenta >= Number(cup.consumo_minimo)
      ) {
        descuentoCupon =
          cup.tipo_descuento === 'PORCENTAJE'
            ? Number(((subtotalVenta * Number(cup.valor_descuento)) / 100).toFixed(2))
            : Number(Math.min(Number(cup.valor_descuento), subtotalVenta).toFixed(2));

        await conn.execute('UPDATE cupones SET usos_actuales = usos_actuales + 1 WHERE id = ?', [
          cup.id
        ]);
      }
    }

    let descuentoPuntos = 0;
    if (clienteId && canjearPuntos > 0) {
      const [clDataRows] = await conn.execute(
        'SELECT puntos_club FROM clientes WHERE id = ? FOR UPDATE',
        [clienteId]
      );
      const puntosDisponibles = Number(clDataRows[0]?.puntos_club || 0);
      if (canjearPuntos > puntosDisponibles) canjearPuntos = puntosDisponibles;

      descuentoPuntos = Number((canjearPuntos * solesPorPunto).toFixed(2));
      const montoRestante = subtotalVenta - descuentoCupon;
      if (descuentoPuntos > montoRestante) {
        descuentoPuntos = montoRestante;
        canjearPuntos = Math.ceil(descuentoPuntos / solesPorPunto);
      }

      await conn.execute('UPDATE clientes SET puntos_club = puntos_club - ? WHERE id = ?', [
        canjearPuntos,
        clienteId
      ]);
    }

    const costoFlete = despacho && despacho.flete !== undefined ? Number(Number(despacho.flete).toFixed(2)) : 0;
    const totalAPagar = Number(
      (Math.max(0, subtotalVenta - descuentoCupon - descuentoPuntos) + costoFlete).toFixed(2)
    );
    const subtotalGravado = Number((totalAPagar / 1.18).toFixed(2));
    const totalIgv = Number((totalAPagar - subtotalGravado).toFixed(2));

    const puntosGanados = clienteId ? Math.floor(totalAPagar * puntosPorSol) : 0;
    if (clienteId && puntosGanados > 0) {
      await conn.execute('UPDATE clientes SET puntos_club = puntos_club + ? WHERE id = ?', [
        puntosGanados,
        clienteId
      ]);
    }

    let serie = 'B001';
    if (tipoComprobante === 'FACTURA') serie = 'F001';
    else if (tipoComprobante === 'TICKET_POS') serie = 'T001';

    const [corrRows] = await conn.execute(
      'SELECT MAX(CAST(correlativo_comprobante AS UNSIGNED)) AS ultimo FROM pedidos_ventas WHERE serie_comprobante = ?',
      [serie]
    );
    const ultimoNum = Number(corrRows[0]?.ultimo || 0);
    const nuevoCorrelativo = String(ultimoNum + 1).padStart(6, '0');
    const anio = obtenerFechaHoraPeru().slice(0, 4);
    const codigoPedido = `PED-${anio}-${String(Math.floor(Math.random() * 99999) + 1).padStart(5, '0')}`;

    let pagoConciliado = ['EFECTIVO', 'TARJETA_POS'].includes(metodoPago) ? 1 : 0;
    if (canalVenta === 'POS' && metodoPago === 'YAPE') {
      pagoConciliado = 1;
    }
    const estadoPedido = pagoConciliado === 1 ? 'PAGADO' : 'PENDIENTE_VERIFICACION';

    const [vResult] = await conn.execute(
      `INSERT INTO pedidos_ventas (
        codigo_pedido, tipo_comprobante, serie_comprobante, correlativo_comprobante,
        cliente_id, usuario_cajero_id, canal_venta, subtotal_gravado, total_igv,
        descuento_cupon, descuento_puntos, costo_flete, total_pagar, puntos_ganados,
        puntos_canjeados, metodo_pago, numero_operacion_banco, voucher_bancario_url,
        pago_conciliado, estado_pedido
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        codigoPedido,
        tipoComprobante,
        serie,
        nuevoCorrelativo,
        clienteId,
        usuarioCajeroId,
        canalVenta,
        subtotalGravado,
        totalIgv,
        descuentoCupon,
        descuentoPuntos,
        costoFlete,
        totalAPagar,
        puntosGanados,
        canjearPuntos,
        metodoPago,
        numeroOperacion || null,
        voucherUrl || null,
        pagoConciliado,
        estadoPedido
      ]
    );

    const pedidoId = Number(vResult.insertId);

    for (const item of itemsValidados) {
      await conn.execute(
        `INSERT INTO pedido_detalles (pedido_id, juguete_id, nombre_juguete, precio_unitario, cantidad, subtotal)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [pedidoId, item.juguete_id, item.nombre, item.precio_unit, item.cantidad, item.subtotal]
      );

      await conn.execute('UPDATE juguetes SET stock_actual = ? WHERE id = ?', [
        item.stock_nuevo,
        item.juguete_id
      ]);

      await conn.execute(
        `INSERT INTO kardex_movimientos (
          juguete_id, usuario_id, tipo_movimiento, stock_anterior,
          cantidad, stock_actual, costo_unitario, glosa_referencia
        ) VALUES (?, ?, 'SALIDA_VENTA', ?, ?, ?, ?, ?)`,
        [
          item.juguete_id,
          usuarioCajeroId,
          item.stock_anterior,
          item.cantidad,
          item.stock_nuevo,
          item.precio_unit,
          `Salida por venta ${canalVenta} ${serie}-${nuevoCorrelativo}`
        ]
      );
    }

    if (despacho && despacho.direccion) {
      await conn.execute(
        `INSERT INTO despachos_logistica (
          pedido_id, direccion_destino, referencia_destino, latitud_destino,
          longitud_destino, distancia_km, costo_flete_calculado, estado_envio
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'POR_DESPACHAR')`,
        [
          pedidoId,
          String(despacho.direccion).trim(),
          String(despacho.referencia || 'Entrega solicitada por cliente').trim(),
          Number(despacho.lat ?? -12.074528),
          Number(despacho.lng ?? -77.049448),
          Number(despacho.distancia_km ?? 0),
          costoFlete
        ]
      );
    }

    if (canalVenta !== 'POS') {
      await conn.execute('DELETE FROM bolsa_compras WHERE usuario_id = ?', [usuarioCajeroId]);
    }

    await conn.commit();

    return exitoso(
      res,
      {
        pedido_id: pedidoId,
        codigo_pedido: codigoPedido,
        tipo_comprobante: tipoComprobante,
        comprobante_correlativo: `${serie}-${nuevoCorrelativo}`,
        total_pagado: totalAPagar,
        puntos_ganados: puntosGanados
      },
      'Venta cerrada y auditada en Kardex.',
      201
    );
  } catch (err) {
    await conn.rollback();
    return error(res, `Error crítico en venta: ${err.message}`, 500);
  } finally {
    conn.release();
  }
}

export async function conciliarVoucher(req, res) {
  try {
    const pedidoId = Number(req.body?.pedido_id || 0);
    if (pedidoId <= 0) {
      return error(res, 'Identificador de pedido no suministrado.', 422);
    }

    await pool.execute(
      "UPDATE pedidos_ventas SET pago_conciliado = 1, estado_pedido = 'PAGADO' WHERE id = ?",
      [pedidoId]
    );

    return exitoso(res, { pedido_id: pedidoId }, 'Voucher conciliado.');
  } catch (err) {
    return error(res, `Error al conciliar voucher: ${err.message}`, 500);
  }
}