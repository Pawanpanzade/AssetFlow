import { Router } from 'express';
import { PERMISSIONS } from '../constants/permissions';
import * as activityLogController from '../controllers/activityLog.controller';
import { authenticate } from '../middleware/authenticate';
import { requirePermission } from '../middleware/authorize';

const router = Router();

router.use(authenticate, requirePermission(PERMISSIONS.ACTIVITY_LOGS_VIEW));

router.get('/', activityLogController.list);

export default router;
