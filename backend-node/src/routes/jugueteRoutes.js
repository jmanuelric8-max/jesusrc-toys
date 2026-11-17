import { Router } from 'express';
import { autenticar, autorizarRoles } from '../middleware/auth.js';
import { uploadImagen } from '../config/cloudinary.js';
import * as JugueteController from '../controllers/jugueteController.js';

const router = Router();

router.get('/', JugueteController.listar);
router.get('/detalle', JugueteController.detalle);
router.get(
  '/alertas-quiebre',
  autenticar,
  autorizarRoles('ADMINISTRADOR', 'ALMACENERO'),
  JugueteController.alertasQuiebre
);
router.post('/', autenticar, autorizarRoles('ADMINISTRADOR', 'ALMACENERO'), JugueteController.crear);
router.put(
  '/actualizar',
  autenticar,
  autorizarRoles('ADMINISTRADOR', 'ALMACENERO'),
  JugueteController.actualizar
);
router.post(
  '/subir-imagen',
  autenticar,
  autorizarRoles('ADMINISTRADOR', 'ALMACENERO'),
  uploadImagen.single('imagen'),
  JugueteController.subirImagen
);
router.put(
  '/actualizar-imagen',
  autenticar,
  autorizarRoles('ADMINISTRADOR', 'ALMACENERO'),
  JugueteController.actualizarImagen
);
router.post(
  '/relacionar',
  autenticar,
  autorizarRoles('ADMINISTRADOR', 'ALMACENERO'),
  JugueteController.relacionar
);
router.delete(
  '/desrelacionar',
  autenticar,
  autorizarRoles('ADMINISTRADOR', 'ALMACENERO'),
  JugueteController.desrelacionar
);

export default router;