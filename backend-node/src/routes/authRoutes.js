import { Router } from 'express';
import { autenticar } from '../middleware/auth.js';
import { uploadImagen } from '../config/cloudinary.js';
import * as AuthController from '../controllers/authController.js';

const router = Router();

router.post('/login', AuthController.login);
router.post('/registro-cliente', AuthController.registroCliente);
router.get('/perfil', autenticar, AuthController.perfil);
router.put('/perfil', autenticar, AuthController.actualizarPerfil);
router.post('/foto-perfil', autenticar, uploadImagen.single('foto'), AuthController.subirFotoPerfil);
router.get('/sesiones', autenticar, AuthController.listarSesiones);
router.post('/cerrar-sesion', autenticar, AuthController.cerrarSesion);
router.post('/expulsar-sesion', autenticar, AuthController.expulsarSesion);

export default router;