import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'path';
import { env } from './config/environment';
import { rootRouter } from './routes';
import { errorHandler } from './middleware/error.middleware';
import { sendError } from './utils/api-response';

const app: Application = express();

// Behind Nginx the client IP arrives in X-Forwarded-For; without this every visitor shares one rate-limit bucket
if (env.NODE_ENV === 'production') app.set('trust proxy', 1);
app.disable('x-powered-by');

// 1. Security Headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// 2. CORS Whitelist
const allowedOrigins =
  env.NODE_ENV === 'production'
    ? [env.FRONTEND_URL]
    : [env.FRONTEND_URL, 'http://localhost:3000', 'http://127.0.0.1:3000'];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    // X-Test-Client-IP lets automated browser tests use isolated rate-limit buckets; never accepted in production
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', ...(env.NODE_ENV !== 'production' ? ['X-Test-Client-IP'] : [])],
  })
);


// 2b. CSRF defence in depth: browsers always send Origin on cross-site state-changing requests.
// A request carrying a foreign Origin is rejected before any cookie-authenticated handler runs.
app.use((req: Request, res: Response, next: NextFunction) => {
  const origin = req.headers.origin;
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && origin && !allowedOrigins.includes(origin)) {
    sendError(res, 'Origin not allowed', 403, 'FORBIDDEN_ORIGIN');
    return;
  }
  next();
});

// 3. Body & Cookie Parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser(env.COOKIE_SECRET));


// 4. Static Media Uploads Serving
const uploadsPath = path.resolve(process.cwd(), env.UPLOAD_DIR);
// Upload file names are random UUIDs and never change, so they can be cached aggressively
app.use('/uploads', express.static(uploadsPath, { maxAge: '30d', immutable: true, fallthrough: true }));

// 5. API V1 Routes
app.use('/api/v1', rootRouter);

// 6. Root Route Welcome
app.get('/', (_req: Request, res: Response) => {
  res.json({
    message: 'ApnaProperty REST API Service',
    docs: '/api/v1/health',
    status: 'online',
  });
});

// 7. 404 Route Not Found Handler
app.use((req: Request, res: Response) => {
  sendError(res, `Route ${req.method} ${req.originalUrl} not found`, 404, 'ROUTE_NOT_FOUND');
});

// 8. Centralized Error Handler (must be last)
app.use(errorHandler);

export default app;
