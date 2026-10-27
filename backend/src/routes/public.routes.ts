import { Router } from 'express';
import * as publicController from '../controllers/public.controller';
import { validateQuery } from '../middleware/validate.middleware';
import { propertyFilterSchema } from '../validators/public.validator';
import { validateBody } from '../middleware/validate.middleware';
import { createLeadSchema, createAppointmentSchema } from '../validators/lead.validator';
import { leadRateLimiter } from '../middleware/rate-limit.middleware';
import { createLead, createAppointment } from '../controllers/public-lead.controller';
import { listPublicPosts, getPublicPost } from '../controllers/blog.controller';
import { getPublicSettings } from '../controllers/settings.controller';
import { listPublicDevelopments, getPublicDevelopment } from '../controllers/development.controller';
import { publicBlogListSchema } from '../validators/blog.validator';

const router = Router();

// ==============================================================================
// Public Property Catalog Routes
// ==============================================================================
// Search & filter published properties with pagination
router.get('/properties', validateQuery(propertyFilterSchema), publicController.getProperties);

// Featured showcase properties for homepage slider (must precede :slug)
router.get('/properties/featured', publicController.getFeaturedProperties);

// Get single property details by unique slug
router.get('/properties/:slug', publicController.getPropertyBySlug);

// ==============================================================================
// Public Taxonomy Routes
// ==============================================================================
// Active locations and property counts
router.get('/locations', publicController.getLocations);

// Property categories and property counts
router.get('/categories', publicController.getCategories);

// Standard property amenities
router.get('/amenities', publicController.getAmenities);

// Whitelisted site settings (contact details, hero text, About/Privacy/Terms) and developments
router.get('/settings', getPublicSettings);
router.get('/developments', listPublicDevelopments);
router.get('/developments/:slug', getPublicDevelopment);

// Published blog articles
router.get('/blog', validateQuery(publicBlogListSchema), listPublicPosts);
router.get('/blog/:slug', getPublicPost);

// Lead capture & viewing requests (rate limited)
router.post('/leads', leadRateLimiter, validateBody(createLeadSchema), createLead);
router.post('/appointments', leadRateLimiter, validateBody(createAppointmentSchema), createAppointment);

export const publicRoutes = router;
