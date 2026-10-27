import { z } from 'zod';
import { PublicationStatus } from '@prisma/client';

// Only site-relative upload paths or https URLs are accepted for images (blocks javascript:/data: URLs)
export const imageRef = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || v.startsWith('/uploads/') || /^https:\/\/\S+$/.test(v), { message: 'Use an https:// URL or an /uploads/ path' });

export const blogBodySchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(150),
  excerpt: z.string().trim().max(500).nullable().optional(),
  content: z.string().trim().min(50, 'Article must be at least 50 characters').max(60000),
  coverImage: imageRef.nullable().optional(),
  category: z.string().trim().max(60).nullable().optional(),
  metaTitle: z.string().trim().max(70).nullable().optional(),
  metaDescription: z.string().trim().max(300).nullable().optional(),
});
export const blogUpdateSchema = blogBodySchema.partial();

export const blogStatusSchema = z.object({ status: z.nativeEnum(PublicationStatus) });

export const blogListSchema = z.object({
  search: z.string().trim().optional(),
  status: z.nativeEnum(PublicationStatus).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(15),
});

export const publicBlogListSchema = z.object({
  category: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(24).default(9),
});
