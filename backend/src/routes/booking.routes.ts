import { Router } from 'express';
import { PERMISSIONS } from '../constants/permissions';
import * as resourceController from '../controllers/resource.controller';
import { authenticate } from '../middleware/authenticate';
import { requirePermission } from '../middleware/authorize';
import { validateRequest } from '../middleware/validateRequest';
import {
  bookingIdValidator,
  createBookingValidator,
  createResourceValidator,
  resourceIdValidator,
  updateResourceValidator,
} from '../validators/booking.validator';

const router = Router();

router.use(authenticate, requirePermission(PERMISSIONS.BOOKINGS_VIEW));

router.get('/resources', resourceController.listResources);
router.post(
  '/resources',
  requirePermission(PERMISSIONS.BOOKINGS_MANAGE_RESOURCES),
  createResourceValidator,
  validateRequest,
  resourceController.createResource,
);
router.patch(
  '/resources/:id',
  requirePermission(PERMISSIONS.BOOKINGS_MANAGE_RESOURCES),
  updateResourceValidator,
  validateRequest,
  resourceController.updateResource,
);
router.delete(
  '/resources/:id',
  requirePermission(PERMISSIONS.BOOKINGS_MANAGE_RESOURCES),
  resourceIdValidator,
  validateRequest,
  resourceController.deleteResource,
);

router.get('/', resourceController.listBookings);
router.post(
  '/',
  requirePermission(PERMISSIONS.BOOKINGS_CREATE),
  createBookingValidator,
  validateRequest,
  resourceController.createBooking,
);
router.patch(
  '/:id/cancel',
  bookingIdValidator,
  validateRequest,
  resourceController.cancelBooking,
);

export default router;
