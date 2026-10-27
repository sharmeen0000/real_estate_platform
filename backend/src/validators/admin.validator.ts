import { z } from 'zod';
import {
  Purpose,
  AreaUnit,
  PublicationStatus,
  AvailabilityStatus,
  LeadStatus,
  LeadPriority,
  ActivityType,
  AppointmentStatus,
} from '@prisma/client';

const num = (label: string) => z.coerce.number({ invalid_type_error: `${label} must be a number` });

// Whitelisted fields only (prevents mass-assignment of id, slug, referenceCode, listingAgentId etc.)
export const propertyBodySchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(150),
  description: z.string().trim().min(20, 'Description must be at least 20 characters').max(5000),
  price: num('Price').positive('Price must be greater than zero'),
  purpose: z.nativeEnum(Purpose),
  bedrooms: num('Bedrooms').int().min(0).max(50).nullable().optional(),
  bathrooms: num('Bathrooms').int().min(0).max(50).nullable().optional(),
  areaSize: num('Area size').positive('Area size must be greater than zero'),
  areaUnit: z.nativeEnum(AreaUnit).default(AreaUnit.MARLA),
  address: z.string().trim().min(3).max(255),
  locationId: z.string().uuid('Select a location'),
  categoryId: z.string().uuid('Select a category'),
  developmentId: z.string().uuid().nullable().optional(),
  isFeatured: z.boolean().default(false),
  amenityIds: z.array(z.string().uuid()).default([]),
});
export const propertyUpdateSchema = propertyBodySchema.partial();

export const propertyListSchema = z.object({
  search: z.string().trim().optional(),
  publicationStatus: z.nativeEnum(PublicationStatus).optional(),
  availabilityStatus: z.nativeEnum(AvailabilityStatus).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(15),
});

export const propertyStatusSchema = z
  .object({
    publicationStatus: z.nativeEnum(PublicationStatus).optional(),
    availabilityStatus: z.nativeEnum(AvailabilityStatus).optional(),
    isFeatured: z.boolean().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'Provide at least one status field' });

export const imageUpdateSchema = z.object({
  isPrimary: z.boolean().optional(),
  caption: z.string().trim().max(200).nullable().optional(),
  displayOrder: z.number().int().min(0).optional(),
});

// Dashboard range; omit for "all time"
export const analyticsQuerySchema = z.object({
  days: z.enum(['7', '30', '90', '365']).optional(),
});

export const leadListSchema = z.object({
  search: z.string().trim().optional(),
  status: z.nativeEnum(LeadStatus).optional(),
  assignedAgentId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(15),
});

export const leadStatusSchema = z.object({
  status: z.nativeEnum(LeadStatus),
  notes: z.string().trim().max(1000).optional(),
  lostReason: z.string().trim().max(255).nullable().optional(),
});

export const leadPrioritySchema = z.object({ priority: z.nativeEnum(LeadPriority) });
export const leadAssignSchema = z.object({ agentId: z.string().uuid().nullable() });

export const leadActivitySchema = z.object({
  activityType: z.nativeEnum(ActivityType).refine((t) => t !== ActivityType.INQUIRY_CREATED && t !== ActivityType.STATUS_CHANGE, {
    message: 'This activity type is system generated',
  }),
  notes: z.string().trim().min(2, 'Add a note').max(2000),
  nextFollowUpDate: z.coerce.date().nullable().optional(),
});

export const appointmentListSchema = z.object({
  status: z.nativeEnum(AppointmentStatus).optional(),
  upcoming: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const appointmentUpdateSchema = z.object({
  status: z.nativeEnum(AppointmentStatus).optional(),
  scheduledDateTime: z.coerce.date().optional(),
  agentId: z.string().uuid().nullable().optional(),
  agentNotes: z.string().trim().max(1000).nullable().optional(),
});
