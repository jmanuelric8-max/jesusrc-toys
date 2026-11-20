import { Router } from 'express';
import { autenticar, autorizarRoles } from '../middleware/auth.js';
import * as CategoriaController from '../controllers/categoriaController.js';

const router = Router();

router.get('/', CategoriaController.listar);
router.post('/', autenticar, autorizarRoles('ADMINISTRADOR', 'ALMACENERO'), CategoriaController.crear);
router.put('/', autenticar, autorizarRoles('ADMINISTRADOR', 'ALMACENERO'), CategoriaController.actualizar);
router.put(
  '/cambiar-estado',
  autenticar,
  autorizarRoles('ADMINISTRADOR', 'ALMACENERO'),
  CategoriaController.cambiarEstado
);

export default router;