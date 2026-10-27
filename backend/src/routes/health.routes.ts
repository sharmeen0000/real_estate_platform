import { Router, Request, Response } from 'express';
import { sendSuccess } from '../utils/api-response';
import { env } from '../config/environment';
import { prisma } from '../config/database';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  const healthData = {
    status: 'healthy',
    system: 'ApnaProperty REST API Gateway',
    version: '1.0.0',
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    nodeVersion: process.version,
  };

  sendSuccess(res, healthData, 'ApnaProperty API Gateway is operational');
});

// Readiness: verifies the database is reachable (used by the deploy script and uptime monitors)
router.get('/ready', async (_req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    sendSuccess(res, { database: 'up' }, 'Ready');
  } catch {
    res.status(503).json({ success: false, message: 'Database unavailable', error: { code: 'NOT_READY' } });
  }
});

export const healthRoutes = router;
