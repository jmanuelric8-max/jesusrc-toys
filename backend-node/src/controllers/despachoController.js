import pool from '../config/database.js';
import { exitoso, error } from '../utils/response.js';

function deg2rad(grados) {
  return grados * (Math.PI / 180);
}

export async function calcularFlete(req, res) {
  try {
    const latDestino = Number(req.query?.lat || 0);
    const lngDestino = Number(req.query?.lng || 0);

    if (!latDestino || !lngDestino) {
      return error(res, 'Coordenadas geográficas de entrega requeridas.', 422);
    }

    const [rows] = await pool.query(
      'SELECT latitud_almacen, longitud_almacen, costo_flete_base, costo_flete_km FROM configuracion_empresa LIMIT 1'
    );
    const empresa = rows[0];

    const latOrigen = Number(empresa.latitud_almacen);
    const lngOrigen = Number(empresa.longitud_almacen);
    const fleteBase = Number(empresa.costo_flete_base);
    const fleteKm = Number(empresa.costo_flete_km);

    const radioTierra = 6371.0;
    const dLat = deg2rad(latDestino - latOrigen);
    const dLng = deg2rad(lngDestino - lngOrigen);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(deg2rad(latOrigen)) *
        Math.cos(deg2rad(latDestino)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distanciaKm = Number((radioTierra * c).toFixed(2));
    const costoFlete = Number((fleteBase + distanciaKm * fleteKm).toFixed(2));

    return exitoso(
      res,
      {
        almacen_origen: { lat: latOrigen, lng: lngOrigen },
        destino: { lat: latDestino, lng: lngDestino },
        distancia_km: distanciaKm,
        flete_base: fleteBase,
        costo_por_km: fleteKm,
        total_flete: costoFlete
      },
      'Tarifa logística calculada exitosamente.'
    );
  } catch (err) {
    return error(res, `Error al calcular flete geodésico: ${err.message}`, 500);
  }
}

export async function listarDespachos(_req, res) {
  try {
    const query = `
      SELECT d.id AS despacho_id, d.pedido_id, d.direccion_destino, d.referencia_destino,
             d.latitud_destino, d.longitud_destino, d.distancia_km, d.costo_flete_calculado,
             d.repartidor_asignado, d.telefono_repartidor,
             d.estado_envio, d.fecha_entrega, d.updated_at,
             pv.codigo_pedido, pv.total_pagar, pv.metodo_pago,
             c.numero_documento AS cliente_documento,
             CONCAT(u.nombres, ' ', u.apellidos) AS cliente_nombre,
             u.telefono AS cliente_telefono
      FROM despachos_logistica d
      INNER JOIN pedidos_ventas pv ON d.pedido_id = pv.id
      INNER JOIN clientes c ON pv.cliente_id = c.id
      INNER JOIN usuarios u ON c.usuario_id = u.id
      ORDER BY d.id DESC
    `;
    const [rows] = await pool.query(query);
    return exitoso(res, rows, 'Bandeja logística de despachos y repartos.');
  } catch (err) {
    return error(res, `Error al listar despachos: ${err.message}`, 500);
  }
}

export async function pedidosCliente(req, res) {
  try {
    const [clRows] = await pool.execute('SELECT id FROM clientes WHERE usuario_id = ? LIMIT 1', [
      req.usuario.usuario_id
    ]);
    const clienteId = clRows[0]?.id;

    if (!clienteId) {
      return exitoso(res, [], 'Aún no registras pedidos a tu nombre.');
    }

    const query = `
      SELECT pv.id AS pedido_id, pv.codigo_pedido, pv.tipo_comprobante,
             CONCAT(pv.serie_comprobante, '-', pv.correlativo_comprobante) AS comprobante,
             pv.total_pagar, pv.metodo_pago, pv.estado_pedido, pv.created_at,
             COALESCE(d.estado_envio, 'POR_DESPACHAR') AS estado_envio,
             COALESCE(d.direccion_destino, 'Entrega en tienda / Domicilio') AS direccion_destino,
             COALESCE(d.distancia_km, 0.00) AS distancia_km,
             d.repartidor_asignado, d.telefono_repartidor,
             (SELECT COUNT(*) FROM pedido_detalles pd WHERE pd.pedido_id = pv.id) AS total_items,
             (SELECT GROUP_CONCAT(pd.nombre_juguete SEPARATOR ', ') FROM pedido_detalles pd WHERE pd.pedido_id = pv.id) AS resumen_items
      FROM pedidos_ventas pv
      LEFT JOIN despachos_logistica d ON pv.id = d.pedido_id
      WHERE pv.cliente_id = ?
      ORDER BY pv.id DESC
    `;
    const [rows] = await pool.execute(query, [clienteId]);
    return exitoso(res, rows, 'Historial de compras y seguimiento de entrega.');
  } catch (err) {
    return error(res, `Error al obtener pedidos del cliente: ${err.message}`, 500);
  }
}

export async function cambiarEstadoDespacho(req, res) {
  try {
    const despachoId = Number(req.body?.despacho_id || 0);
    const nuevoEstado = String(req.body?.nuevo_estado || '').trim().toUpperCase();

    if (
      despachoId <= 0 ||
      !['POR_DESPACHAR', 'EN_CAMINO', 'ENTREGADO', 'NO_ENTREGADO'].includes(nuevoEstado)
    ) {
      return error(res, 'Parámetros de despacho no válidos.', 422);
    }

    const campos = [
      'estado_envio = ?',
      `fecha_entrega = ${nuevoEstado === 'ENTREGADO' ? 'NOW()' : 'NULL'}`
    ];
    const params = [nuevoEstado];

    if (Object.prototype.hasOwnProperty.call(req.body || {}, 'repartidor_asignado')) {
      campos.push('repartidor_asignado = ?');
      params.push(
        req.body.repartidor_asignado ? String(req.body.repartidor_asignado).trim() : null
      );
    }

    if (Object.prototype.hasOwnProperty.call(req.body || {}, 'telefono_repartidor')) {
      campos.push('telefono_repartidor = ?');
      params.push(
        req.body.telefono_repartidor ? String(req.body.telefono_repartidor).trim() : null
      );
    }

    params.push(despachoId);

    await pool.execute(
      `UPDATE despachos_logistica SET ${campos.join(', ')} WHERE id = ?`,
      params
    );

    return exitoso(
      res,
      { despacho_id: despachoId, estado: nuevoEstado },
      'Estado y asignación de reparto actualizados.'
    );
  } catch (err) {
    return error(res, `Error al actualizar despacho: ${err.message}`, 500);
  }
}