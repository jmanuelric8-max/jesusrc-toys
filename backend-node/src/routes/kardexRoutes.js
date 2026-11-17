import { Router } from 'express';
import { autenticar, autorizarRoles } from '../middleware/auth.js';
import * as KardexController from '../controllers/kardexController.js';

const router = Router();

router.get('/', autenticar, autorizarRoles('ADMINISTRADOR', 'ALMACENERO'), KardexController.consultar);
router.post(
  '/ajuste',
  autenticar,
  autorizarRoles('ADMINISTRADOR', 'ALMACENERO'),
  KardexController.registrarAjuste
);

export default router;