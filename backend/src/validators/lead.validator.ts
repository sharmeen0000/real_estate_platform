import { z } from 'zod';
import { AppointmentType } from '@prisma/client';

const phoneSchema = z
  .string({ required_error: 'Phone is required' })
  .trim()
  .refine((v) => v.replace(/\D/g, '').length >= 10 && /^[+\d\s()-]+$/.test(v), {
    message: 'Enter a valid phone number (at least 10 digits)',
  });

const contactFields = {
  fullName: z.string({ required_error: 'Full name is required' }).trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string({ required_error: 'Email is required' }).trim().toLowerCase().email('Enter a valid email address'),
  phone: phoneSchema,
  propertyId: z.string().uuid().optional(),
  // Honeypot: real users never fill this hidden field
  website: z.string().max(0).optional(),
};

export const createLeadSchema = z.object({
  ...contactFields,
  message: z.string({ required_error: 'Message is required' }).trim().min(5, 'Message must be at least 5 characters').max(1000),
  source: z.enum(['WEBSITE_INQUIRY', 'PROPERTY_DETAIL_PAGE', 'CALLBACK_REQUEST', 'CONTACT_PAGE']).default('WEBSITE_INQUIRY'),
});

export const createAppointmentSchema = z.object({
  ...contactFields,
  scheduledDateTime: z.coerce.date({ invalid_type_error: 'Choose a valid date and time' }),
  appointmentType: z.nativeEnum(AppointmentType).default(AppointmentType.IN_PERSON),
  notes: z.string().trim().max(1000).optional(),
});

export type CreateLeadInput = z.infer<typeof createLeadSchema>;
export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;
