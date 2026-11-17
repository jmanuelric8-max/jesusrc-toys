import { Router } from 'express';
import { autenticar, autorizarRoles } from '../middleware/auth.js';
import * as ProveedorController from '../controllers/proveedorController.js';

const router = Router();

router.get(
  '/',
  autenticar,
  autorizarRoles('ADMINISTRADOR', 'ALMACENERO'),
  ProveedorController.listar
);
router.post(
  '/',
  autenticar,
  autorizarRoles('ADMINISTRADOR', 'ALMACENERO'),
  ProveedorController.crear
);

export default router;