import { Router } from 'express';
import { autenticar, autorizarRoles } from '../middleware/auth.js';
import { uploadImagen } from '../config/cloudinary.js';
import * as VentaController from '../controllers/ventaController.js';
import * as DespachoController from '../controllers/despachoController.js';

const router = Router();

router.get('/', autenticar, autorizarRoles('ADMINISTRADOR', 'CAJERO'), VentaController.listarVentas);
router.post('/anular', autenticar, autorizarRoles('ADMINISTRADOR'), VentaController.anularVenta);
router.get('/calcular-flete', DespachoController.calcularFlete);
router.get(
  '/despachos',
  autenticar,
  autorizarRoles('ADMINISTRADOR', 'CAJERO'),
  DespachoController.listarDespachos
);
router.get('/mis-pedidos', autenticar, DespachoController.pedidosCliente);
router.put(
  '/cambiar-estado-despacho',
  autenticar,
  autorizarRoles('ADMINISTRADOR', 'CAJERO'),
  DespachoController.cambiarEstadoDespacho
);
router.post('/crear', autenticar, VentaController.crear);
router.post('/subir-voucher', autenticar, uploadImagen.single('voucher'), VentaController.subirVoucher);
router.put(
  '/conciliar-voucher',
  autenticar,
  autorizarRoles('ADMINISTRADOR', 'CAJERO'),
  VentaController.conciliarVoucher
);

export default router;