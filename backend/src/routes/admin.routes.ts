import { Router } from 'express';
import multer from 'multer';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import { validateBody, validateQuery } from '../middleware/validate.middleware';
import * as v from '../validators/admin.validator';
import * as props from '../controllers/admin-property.controller';
import * as crm from '../controllers/admin-crm.controller';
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
router.get('/analytics/overview', crm.getOverview);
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

export const adminRoutes = router;
