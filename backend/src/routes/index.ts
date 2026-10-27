import { Router } from 'express';
import { healthRoutes } from './health.routes';
import { publicRoutes } from './public.routes';
import { authRoutes } from './auth.routes';
import { adminRoutes } from './admin.routes';

const router = Router();

// Health check endpoint: /api/v1/health
router.use('/health', healthRoutes);

// Public catalog & taxonomy endpoints: /api/v1/public/*
router.use('/public', publicRoutes);

// Authentication & session management endpoints: /api/v1/auth/*
router.use('/auth', authRoutes);

// Protected staff endpoints: /api/v1/admin/*
router.use('/admin', adminRoutes);

export const rootRouter = router;
