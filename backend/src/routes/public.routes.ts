import { Router } from 'express';
import * as publicController from '../controllers/public.controller';
import { validateQuery } from '../middleware/validate.middleware';
import { propertyFilterSchema } from '../validators/public.validator';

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

export const publicRoutes = router;
