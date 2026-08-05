import { Router } from 'express';
import { PERMISSIONS } from '../constants/permissions';
import * as roleController from '../controllers/role.controller';
import { authenticate } from '../middleware/authenticate';
import { requirePermission } from '../middleware/authorize';
import { validateRequest } from '../middleware/validateRequest';
import { createRoleValidator, roleIdValidator, updateRoleValidator } from '../validators/role.validator';

const router = Router();

router.use(authenticate, requirePermission(PERMISSIONS.ROLES_MANAGE));

router.get('/', roleController.list);
router.post('/', createRoleValidator, validateRequest, roleController.create);
router.patch('/:id', updateRoleValidator, validateRequest, roleController.update);
router.delete('/:id', roleIdValidator, validateRequest, roleController.remove);

export default router;
