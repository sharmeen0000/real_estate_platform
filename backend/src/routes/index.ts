import { Router } from 'express';
import { healthRoutes } from './health.routes';

const router = Router();

// Health check endpoint: /api/v1/health
router.use('/health', healthRoutes);

export const rootRouter = router;
