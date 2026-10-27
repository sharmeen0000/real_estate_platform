import { Router } from 'express';
import multer from 'multer';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import { validateBody, validateQuery } from '../middleware/validate.middleware';
import * as v from '../validators/admin.validator';
import * as props from '../controllers/admin-property.controller';
import * as crm from '../controllers/admin-crm.controller';
import * as master from '../controllers/admin-master.controller';
import * as mv from '../validators/master.validator';
import * as blog from '../controllers/blog.controller';
import * as bv from '../validators/blog.validator';
import * as settings from '../controllers/settings.controller';
import { settingsUpdateSchema } from '../services/site-settings';
import { AppError } from '../utils/api-response';

const router = Router();
const ALL_STAFF = [Role.SUPER_ADMIN, Role.ADMIN, Role.AGENT];
const ADMINS = [Role.SUPER_ADMIN, Role.ADMIN];

// Every admin route requires a valid access token and an active staff account
router.use(requireAuth, requireRole(ALL_STAFF));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, cb) => {
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) cb(null, true);
    else cb(new AppError('Only JPEG, PNG or WebP images are allowed', 400, 'INVALID_IMAGE'));
  },
});

// Dashboard & lookups
router.get('/analytics/overview', validateQuery(v.analyticsQuerySchema), crm.getOverview);
router.get('/lookups', crm.getLookups);
router.get('/notifications', crm.listNotifications);
router.post('/notifications/read', crm.markNotificationsRead);

// Properties
router.get('/properties', validateQuery(v.propertyListSchema), props.listProperties);
router.post('/properties', validateBody(v.propertyBodySchema), props.createProperty);
router.get('/properties/:id', props.getProperty);
router.put('/properties/:id', validateBody(v.propertyUpdateSchema), props.updateProperty);
router.patch('/properties/:id/status', validateBody(v.propertyStatusSchema), props.updatePropertyStatus);
router.delete('/properties/:id', requireRole(ADMINS), props.archiveProperty);
router.post('/properties/:id/images', upload.array('images', 10), props.uploadImages);
router.patch('/properties/:id/images/:imageId', validateBody(v.imageUpdateSchema), props.updateImage);
router.delete('/properties/:id/images/:imageId', props.deleteImage);

// Leads
router.get('/leads', validateQuery(v.leadListSchema), crm.listLeads);
router.get('/leads/:id', crm.getLead);
router.patch('/leads/:id/status', validateBody(v.leadStatusSchema), crm.updateLeadStatus);
router.patch('/leads/:id/priority', validateBody(v.leadPrioritySchema), crm.updateLeadPriority);
router.patch('/leads/:id/assign', requireRole(ADMINS), validateBody(v.leadAssignSchema), crm.assignLead);
router.post('/leads/:id/activities', validateBody(v.leadActivitySchema), crm.addLeadActivity);

// Appointments
router.get('/appointments', validateQuery(v.appointmentListSchema), crm.listAppointments);
router.patch('/appointments/:id', validateBody(v.appointmentUpdateSchema), crm.updateAppointment);

// Master data (administrators only; referenced records cannot be deleted)
router.post('/locations', requireRole(ADMINS), validateBody(mv.locationSchema), master.createLocation);
router.put('/locations/:id', requireRole(ADMINS), validateBody(mv.locationSchema.partial()), master.updateLocation);
router.delete('/locations/:id', requireRole(ADMINS), master.deleteLocation);
router.post('/categories', requireRole(ADMINS), validateBody(mv.categorySchema), master.createCategory);
router.put('/categories/:id', requireRole(ADMINS), validateBody(mv.categorySchema.partial()), master.updateCategory);
router.delete('/categories/:id', requireRole(ADMINS), master.deleteCategory);
router.post('/amenities', requireRole(ADMINS), validateBody(mv.amenitySchema), master.createAmenity);
router.put('/amenities/:id', requireRole(ADMINS), validateBody(mv.amenitySchema.partial()), master.updateAmenity);
router.delete('/amenities/:id', requireRole(ADMINS), master.deleteAmenity);
router.post('/developments', requireRole(ADMINS), validateBody(mv.developmentSchema), master.createDevelopment);
router.put('/developments/:id', requireRole(ADMINS), validateBody(mv.developmentSchema.partial()), master.updateDevelopment);
router.delete('/developments/:id', requireRole(ADMINS), master.deleteDevelopment);

// Staff accounts (rank rules enforced in the controller)
router.get('/users', requireRole(ADMINS), master.listUsers);
router.post('/users', requireRole(ADMINS), validateBody(mv.userCreateSchema), master.createUser);
router.patch('/users/:id', requireRole(ADMINS), validateBody(mv.userUpdateSchema), master.updateUser);

// Blog / insights (administrators only)
router.get('/blog', requireRole(ADMINS), validateQuery(bv.blogListSchema), blog.listPosts);
router.post('/blog', requireRole(ADMINS), validateBody(bv.blogBodySchema), blog.createPost);
router.get('/blog/:id', requireRole(ADMINS), blog.getPost);
router.put('/blog/:id', requireRole(ADMINS), validateBody(bv.blogUpdateSchema), blog.updatePost);
router.patch('/blog/:id/status', requireRole(ADMINS), validateBody(bv.blogStatusSchema), blog.setPostStatus);

// Site settings: hero text, contact details, social links, About/Privacy/Terms text (administrators only)
router.get('/settings', requireRole(ADMINS), settings.getAdminSettings);
router.put('/settings', requireRole(ADMINS), validateBody(settingsUpdateSchema), settings.updateSettings);

export const adminRoutes = router;
