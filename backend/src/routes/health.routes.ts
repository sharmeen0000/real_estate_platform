import { Router, Request, Response } from 'express';
import { sendSuccess } from '../utils/api-response';
import { env } from '../config/environment';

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

export const healthRoutes = router;
