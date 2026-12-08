import { Router } from 'express';
import * as dashboardController from '../controllers/dashboard.controller';
import { authenticate } from '../middleware/authenticate';
import { requireRole } from '../middleware/authorize';
import { ROLE_NAMES } from '../constants/roles';

const router = Router();

router.use(authenticate);

router.get('/kpis', dashboardController.kpis);
router.get('/reports/by-category', dashboardController.reportsByCategory);
router.get('/reports/by-status', dashboardController.reportsByStatus);
router.get('/reports/pdf', requireRole(ROLE_NAMES.ADMIN), dashboardController.downloadPdfReport);

export default router;
