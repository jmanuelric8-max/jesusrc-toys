import { Router } from 'express';
import { autenticar, autorizarRoles } from '../middleware/auth.js';
import * as DeseoController from '../controllers/deseoController.js';

const router = Router();

router.get('/', autenticar, DeseoController.obtenerDeseos);
router.post('/toggle', autenticar, DeseoController.toggleDeseo);
router.get(
  '/demanda',
  autenticar,
  autorizarRoles('ADMINISTRADOR'),
  DeseoController.reporteDemandaPredictiva
);

export default router;