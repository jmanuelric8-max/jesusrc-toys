import { Router } from 'express';
import { autenticar, autorizarRoles } from '../middleware/auth.js';
import * as CuponController from '../controllers/cuponController.js';

const router = Router();

router.get('/', autenticar, autorizarRoles('ADMINISTRADOR'), CuponController.listar);
router.get('/disponibles', autenticar, CuponController.disponibles);
router.post('/', autenticar, autorizarRoles('ADMINISTRADOR'), CuponController.crear);
router.put(
  '/cambiar-estado',
  autenticar,
  autorizarRoles('ADMINISTRADOR'),
  CuponController.cambiarEstado
);
router.post('/validar', CuponController.validar);

export default router;