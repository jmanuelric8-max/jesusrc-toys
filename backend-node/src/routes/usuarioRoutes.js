import { Router } from 'express';
import { autenticar, autorizarRoles } from '../middleware/auth.js';
import * as UsuarioController from '../controllers/usuarioController.js';

const router = Router();

router.get('/', autenticar, autorizarRoles('ADMINISTRADOR'), UsuarioController.listar);
router.get('/roles', autenticar, autorizarRoles('ADMINISTRADOR'), UsuarioController.listarRoles);
router.post('/', autenticar, autorizarRoles('ADMINISTRADOR'), UsuarioController.crear);
router.put(
  '/cambiar-estado',
  autenticar,
  autorizarRoles('ADMINISTRADOR'),
  UsuarioController.cambiarEstado
);

export default router;