export function obtenerFechaHoraPeru(fecha = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).format(fecha);
}

export function jsonResponse(res, exito, mensaje, datos = null, codigoHttp = 200) {
  return res.status(codigoHttp).json({
    exito,
    mensaje,
    timestamp: obtenerFechaHoraPeru(),
    datos
  });
}

export function exitoso(res, datos = null, mensaje = 'Operación procesada con éxito.', codigoHttp = 200) {
  return jsonResponse(res, true, mensaje, datos, codigoHttp);
}

export function error(res, mensaje, codigoHttp = 400, detalles = null) {
  return jsonResponse(res, false, mensaje, detalles, codigoHttp);
}