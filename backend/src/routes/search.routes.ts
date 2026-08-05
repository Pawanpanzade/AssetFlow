import { Router } from 'express';
import * as searchController from '../controllers/search.controller';
import { authenticate } from '../middleware/authenticate';

const router = Router();

router.get('/', authenticate, searchController.globalSearch);

export default router;
