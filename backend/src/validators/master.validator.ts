import { z } from 'zod';
import { Role } from '@prisma/client';
import { imageRef } from './blog.validator';

export const locationSchema = z.object({
  city: z.string().trim().min(2).max(80),
  area: z.string().trim().min(2).max(80),
  society: z.string().trim().max(80).nullable().optional(),
  latitude: z.coerce.number().min(-90).max(90).nullable().optional(),
  longitude: z.coerce.number().min(-180).max(180).nullable().optional(),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  parentType: z.enum(['RESIDENTIAL', 'COMMERCIAL', 'PLOT']),
  icon: z.string().trim().max(60).nullable().optional(),
  description: z.string().trim().max(500).nullable().optional(),
});

export const amenitySchema = z.object({
  name: z.string().trim().min(2).max(80),
  category: z.enum(['GENERAL', 'SECURITY', 'LEISURE']),
  iconName: z.string().trim().max(60).nullable().optional(),
});

export const developmentSchema = z.object({
  name: z.string().trim().min(2).max(120),
  developerName: z.string().trim().max(120).nullable().optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  bannerImage: imageRef.nullable().optional(), // https:// URL or /uploads/ path only
});

const passwordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .regex(/[a-z]/, 'Include a lowercase letter')
  .regex(/[A-Z]/, 'Include an uppercase letter')
  .regex(/\d/, 'Include a number');

export const userCreateSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().trim().max(30).nullable().optional(),
  role: z.nativeEnum(Role),
  password: passwordSchema,
});

export const userUpdateSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100),
    phone: z.string().trim().max(30).nullable(),
    role: z.nativeEnum(Role),
    isActive: z.boolean(),
    password: passwordSchema,
  })
  .partial();
