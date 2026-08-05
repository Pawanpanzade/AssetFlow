import { Router } from 'express';
import * as dashboardController from '../controllers/dashboard.controller';
import { authenticate } from '../middleware/authenticate';

const router = Router();

router.use(authenticate);

router.get('/kpis', dashboardController.kpis);
router.get('/reports/by-category', dashboardController.reportsByCategory);
router.get('/reports/by-status', dashboardController.reportsByStatus);

export default router;
