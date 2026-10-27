import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'path';
import { env } from './config/environment';
import { rootRouter } from './routes';
import { errorHandler } from './middleware/error.middleware';
import { sendError } from './utils/api-response';

const app: Application = express();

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


// 3. Body & Cookie Parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser(env.COOKIE_SECRET));


// 4. Static Media Uploads Serving
const uploadsPath = path.resolve(process.cwd(), env.UPLOAD_DIR);
app.use('/uploads', express.static(uploadsPath));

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
