import { Router } from 'express';
import { autenticar, autorizarRoles } from '../middleware/auth.js';
import * as ReclamacionController from '../controllers/reclamacionController.js';

const router = Router();

router.post('/registrar', ReclamacionController.registrar);
router.get('/listar', autenticar, autorizarRoles('ADMINISTRADOR'), ReclamacionController.listar);
router.get('/consultar', ReclamacionController.consultarPorCodigo);
router.put(
  '/responder',
  autenticar,
  autorizarRoles('ADMINISTRADOR'),
  ReclamacionController.responder
);

export default router;