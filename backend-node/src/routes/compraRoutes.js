import { Router } from 'express';
import { autenticar, autorizarRoles } from '../middleware/auth.js';
import * as CompraController from '../controllers/compraController.js';

const router = Router();

router.get('/', autenticar, autorizarRoles('ADMINISTRADOR', 'ALMACENERO'), CompraController.listar);
router.get(
  '/detalle',
  autenticar,
  autorizarRoles('ADMINISTRADOR', 'ALMACENERO'),
  CompraController.detalle
);
router.post(
  '/',
  autenticar,
  autorizarRoles('ADMINISTRADOR', 'ALMACENERO'),
  CompraController.registrar
);

export default router;