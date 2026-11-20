import { Router } from 'express';
import { autenticar, autorizarRoles } from '../middleware/auth.js';
import * as ClienteController from '../controllers/clienteController.js';

const router = Router();

router.get('/estado-ruleta', autenticar, ClienteController.estadoRuleta);
router.post('/girar-ruleta', autenticar, ClienteController.girarRuleta);
router.get('/', autenticar, autorizarRoles('ADMINISTRADOR', 'CAJERO'), ClienteController.listar);
router.get(
  '/buscar-documento',
  autenticar,
  autorizarRoles('ADMINISTRADOR', 'CAJERO'),
  ClienteController.buscarPorDocumento
);
router.put(
  '/ajustar-puntos',
  autenticar,
  autorizarRoles('ADMINISTRADOR'),
  ClienteController.ajustarPuntos
);

export default router;