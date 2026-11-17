import { Router } from 'express';
import { autenticar, autorizarRoles } from '../middleware/auth.js';
import * as ServidorController from '../controllers/servidorController.js';

const router = Router();

router.get(
  '/metricas',
  autenticar,
  autorizarRoles('ADMINISTRADOR'),
  ServidorController.metricas
);
router.get('/logs', autenticar, autorizarRoles('ADMINISTRADOR'), ServidorController.logs);
router.post(
  '/backup',
  autenticar,
  autorizarRoles('ADMINISTRADOR'),
  ServidorController.ejecutarBackup
);
router.get(
  '/backups',
  autenticar,
  autorizarRoles('ADMINISTRADOR'),
  ServidorController.listarBackups
);
router.get(
  '/descargar',
  autenticar,
  autorizarRoles('ADMINISTRADOR'),
  ServidorController.descargarBackup
);

export default router;