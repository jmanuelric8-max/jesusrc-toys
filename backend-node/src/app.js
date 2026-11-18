import express from 'express';
import pool from './config/database.js';
import { corsMiddleware } from './middleware/cors.js';
import { exitoso, error, obtenerFechaHoraPeru } from './utils/response.js';

import authRoutes from './routes/authRoutes.js';
import usuarioRoutes from './routes/usuarioRoutes.js';
import categoriaRoutes from './routes/categoriaRoutes.js';
import jugueteRoutes from './routes/jugueteRoutes.js';
import proveedorRoutes from './routes/proveedorRoutes.js';
import compraRoutes from './routes/compraRoutes.js';
import kardexRoutes from './routes/kardexRoutes.js';
import clienteRoutes from './routes/clienteRoutes.js';
import cuponRoutes from './routes/cuponRoutes.js';
import ventaRoutes from './routes/ventaRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import empresaRoutes from './routes/empresaRoutes.js';
import reclamacionRoutes from './routes/reclamacionRoutes.js';
import bolsaRoutes from './routes/bolsaRoutes.js';
import deseoRoutes from './routes/deseoRoutes.js';
import resenaRoutes from './routes/resenaRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import servidorRoutes from './routes/servidorRoutes.js';

const app = express();

app.set('trust proxy', 1);
app.use(corsMiddleware);
app.options('*', corsMiddleware);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Diagnóstico de salud del servidor (equivalente a /api/ y /api/estado)
async function handlerEstado(_req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT nombre_comercial, ruc FROM configuracion_empresa LIMIT 1'
    );
    const empresa = rows[0] || {};

    return exitoso(
      res,
      {
        sistema: `API RESTful Oficial - ${empresa.nombre_comercial || 'Jesús RC Toys'}`,
        ruc: empresa.ruc || '20608945123',
        estado_servidor: 'EN_LINEA',
        base_datos: 'CONECTADA_CORRECTAMENTE',
        entorno_node: process.version,
        servidor_hora: obtenerFechaHoraPeru()
      },
      'El servidor backend Node.js opera a plena capacidad comercial.'
    );
  } catch (err) {
    return error(res, `Error de diagnóstico: ${err.message}`, 500);
  }
}

app.get('/', handlerEstado);
app.get('/api', handlerEstado);
app.get('/api/estado', handlerEstado);

// Endpoint que sirve el mapa interactivo estilo Google Maps para Android y Web
app.get('/mapa-selector', (req, res) => {
  const lat = Number(req.query.lat) || -12.074528;
  const lng = Number(req.query.lng) || -77.049448;

  res.send(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    html, body, #map { width: 100%; height: 100%; background: #e2e8f0; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map = L.map('map', { zoomControl: false, attributionControl: false }).setView([${lat}, ${lng}], 15);
    
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      subdomains: 'abcd',
      maxZoom: 19
    }).addTo(map);

    var tiendaIcon = L.divIcon({
      html: '<div style="background:#0F172A;color:#FFF;font-weight:900;font-size:10px;padding:4px 8px;border-radius:10px;border:2px solid #E11D48;white-space:nowrap;box-shadow:0 3px 8px rgba(0,0,0,0.35);">🏪 Tienda Jesús María</div>',
      iconSize: [120, 24],
      iconAnchor: [60, 12]
    });
    L.marker([-12.074528, -77.049448], { icon: tiendaIcon }).addTo(map);

    var pinCliente = L.divIcon({
      html: '<div style="position:relative; transform:translate(-50%, -100%); text-align:center;">' +
            '<div style="background:#E11D48; color:white; width:34px; height:34px; border-radius:50% 50% 50% 0; transform:rotate(-45deg); display:flex; align-items:center; justify-content:center; box-shadow:0 4px 10px rgba(225,29,72,0.5); border:2px solid white;">' +
            '<span style="transform:rotate(45deg); font-size:16px;">📍</span>' +
            '</div>' +
            '<div style="width:10px; height:4px; background:rgba(0,0,0,0.3); border-radius:50%; margin: -2px auto 0 auto;"></div>' +
            '</div>',
      iconSize: [34, 40],
      iconAnchor: [17, 40]
    });

    var marker = L.marker([${lat}, ${lng}], { icon: pinCliente, draggable: true }).addTo(map);

    marker.on('dragend', function(e) {
      var p = marker.getLatLng();
      if (window.AndroidBridge) window.AndroidBridge.onLocationSelected(p.lat, p.lng);
    });

    map.on('click', function(e) {
      marker.setLatLng(e.latlng);
      if (window.AndroidBridge) window.AndroidBridge.onLocationSelected(e.latlng.lat, e.latlng.lng);
    });

    function moverMarcador(nLat, nLng) {
      marker.setLatLng([nLat, nLng]);
      map.flyTo([nLat, nLng], 16);
      setTimeout(function() { map.invalidateSize(); }, 300);
    }

    setTimeout(function() { map.invalidateSize(); }, 300);
    setTimeout(function() { map.invalidateSize(); }, 800);
  </script>
</body>
</html>`);
});

// Módulos completos de la API RESTful
app.use('/api/auth', authRoutes);
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/categorias', categoriaRoutes);
app.use('/api/juguetes', jugueteRoutes);
app.use('/api/proveedores', proveedorRoutes);
app.use('/api/compras', compraRoutes);
app.use('/api/kardex', kardexRoutes);
app.use('/api/clientes', clienteRoutes);
app.use('/api/cupones', cuponRoutes);
app.use('/api/ventas', ventaRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/empresa', empresaRoutes);
app.use('/api/reclamaciones', reclamacionRoutes);
app.use('/api/bolsa', bolsaRoutes);
app.use('/api/deseos', deseoRoutes);
app.use('/api/resenas', resenaRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/servidor', servidorRoutes);

// Manejador de errores de Multer / JSON inválido
app.use((err, _req, res, _next) => {
  if (err) {
    return error(res, err.message || 'Error en la solicitud.', 400);
  }
});

// Ruta no encontrada
app.use((req, res) => {
  return error(
    res,
    `El recurso solicitado '${req.originalUrl}' no fue encontrado en este servidor.`,
    404
  );
});

export default app;