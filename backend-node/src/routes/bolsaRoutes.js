import { Router } from 'express';
import { autenticar } from '../middleware/auth.js';
import * as BolsaController from '../controllers/bolsaController.js';

const router = Router();

router.get('/', autenticar, BolsaController.obtenerBolsa);
router.post('/sincronizar', autenticar, BolsaController.agregarBolsa);

export default router;