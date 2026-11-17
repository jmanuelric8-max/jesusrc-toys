import { Router } from 'express';
import { autenticar, autorizarRoles } from '../middleware/auth.js';
import * as ResenaController from '../controllers/resenaController.js';

const router = Router();

router.get(
  '/moderacion',
  autenticar,
  autorizarRoles('ADMINISTRADOR'),
  ResenaController.listarTodasResenas
);
router.put(
  '/moderar',
  autenticar,
  autorizarRoles('ADMINISTRADOR'),
  ResenaController.moderarResena
);
router.delete(
  '/eliminar',
  autenticar,
  autorizarRoles('ADMINISTRADOR'),
  ResenaController.eliminarResena
);
router.get('/', ResenaController.listarResenas);
router.post('/', autenticar, ResenaController.crearResena);

export default router;