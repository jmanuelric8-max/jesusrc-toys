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