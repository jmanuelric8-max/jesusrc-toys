import { Router } from 'express';
import { autenticar } from '../middleware/auth.js';
import * as ChatController from '../controllers/chatController.js';

const router = Router();

router.get('/conversaciones', autenticar, ChatController.listarConversaciones);
router.get('/contactos', autenticar, ChatController.listarContactos);
router.get('/no-leidos', autenticar, ChatController.contarNoLeidos);
router.post('/iniciar', autenticar, ChatController.iniciarConversacion);
router.get('/mensajes', autenticar, ChatController.obtenerMensajes);
router.post('/enviar', autenticar, ChatController.enviarMensaje);

export default router;