import { Router } from 'express';
import mongoose from 'mongoose';
import { apiResponse } from '../utils/ApiResponse';

const router = Router();

router.get('/', (_req, res) => {
  const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.status(200).json(
    apiResponse('AssetFlow API is healthy', {
      uptimeSeconds: process.uptime(),
      database: dbStates[mongoose.connection.readyState] ?? 'unknown',
      timestamp: new Date().toISOString(),
    }),
  );
});

export default router;
