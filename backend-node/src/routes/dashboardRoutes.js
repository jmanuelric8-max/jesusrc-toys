import { Router } from 'express';
import { autenticar, autorizarRoles } from '../middleware/auth.js';
import * as DashboardController from '../controllers/dashboardController.js';

const router = Router();

router.get('/kpis', autenticar, autorizarRoles('ADMINISTRADOR'), DashboardController.kpis);
router.get(
  '/reporte-ventas',
  autenticar,
  autorizarRoles('ADMINISTRADOR'),
  DashboardController.reporteVentas
);

export default router;