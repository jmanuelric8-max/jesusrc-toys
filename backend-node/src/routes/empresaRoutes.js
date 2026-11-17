import { Router } from 'express';
import { autenticar, autorizarRoles } from '../middleware/auth.js';
import * as EmpresaController from '../controllers/empresaController.js';

const router = Router();

router.get('/configuracion', EmpresaController.obtener);
router.put(
  '/configuracion',
  autenticar,
  autorizarRoles('ADMINISTRADOR'),
  EmpresaController.actualizar
);

export default router;