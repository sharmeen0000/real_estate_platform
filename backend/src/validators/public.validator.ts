import { z } from 'zod';
import { Purpose, AreaUnit } from '@prisma/client';

export const propertyFilterSchema = z
  .object({
    purpose: z.nativeEnum(Purpose).optional(),
    category: z.string().trim().min(1).optional(),
    city: z.string().trim().min(1).optional(),
    area: z.string().trim().min(1).optional(),
    minPrice: z
      .string()
      .optional()
      .transform((val) => (val !== undefined && val !== '' ? parseFloat(val) : undefined))
      .refine((val) => val === undefined || (!isNaN(val) && val >= 0), {
        message: 'minPrice must be a valid non-negative number',
      }),
    maxPrice: z
      .string()
      .optional()
      .transform((val) => (val !== undefined && val !== '' ? parseFloat(val) : undefined))
      .refine((val) => val === undefined || (!isNaN(val) && val >= 0), {
        message: 'maxPrice must be a valid non-negative number',
      }),
    bedrooms: z
      .string()
      .optional()
      .transform((val) => (val !== undefined && val !== '' ? parseInt(val, 10) : undefined))
      .refine((val) => val === undefined || (!isNaN(val) && val >= 0), {
        message: 'bedrooms must be a valid non-negative integer',
      }),
    bathrooms: z
      .string()
      .optional()
      .transform((val) => (val !== undefined && val !== '' ? parseInt(val, 10) : undefined))
      .refine((val) => val === undefined || (!isNaN(val) && val >= 0), {
        message: 'bathrooms must be a valid non-negative integer',
      }),
    minArea: z
      .string()
      .optional()
      .transform((val) => (val !== undefined && val !== '' ? parseFloat(val) : undefined))
      .refine((val) => val === undefined || (!isNaN(val) && val >= 0), {
        message: 'minArea must be a valid non-negative number',
      }),
    maxArea: z
      .string()
      .optional()
      .transform((val) => (val !== undefined && val !== '' ? parseFloat(val) : undefined))
      .refine((val) => val === undefined || (!isNaN(val) && val >= 0), {
        message: 'maxArea must be a valid non-negative number',
      }),
    areaUnit: z.nativeEnum(AreaUnit).optional(),
    sortBy: z.enum(['newest', 'price_asc', 'price_desc', 'area_desc']).default('newest'),
    page: z
      .string()
      .optional()
      .default('1')
      .transform((val) => parseInt(val, 10) || 1)
      .refine((val) => val >= 1, {
        message: 'page must be greater than or equal to 1',
      }),
    limit: z
      .string()
      .optional()
      .default('12')
      .transform((val) => parseInt(val, 10) || 12)
      .refine((val) => val >= 1 && val <= 48, {
        message: 'limit must be between 1 and 48',
      }),
  })
  .refine(
    (data) => {
      if (data.minPrice !== undefined && data.maxPrice !== undefined) {
        return data.minPrice <= data.maxPrice;
      }
      return true;
    },
    {
      message: 'minPrice cannot exceed maxPrice',
      path: ['minPrice'],
    }
  )
  .refine(
    (data) => {
      if (data.minArea !== undefined && data.maxArea !== undefined) {
        return data.minArea <= data.maxArea;
      }
      return true;
    },
    {
      message: 'minArea cannot exceed maxArea',
      path: ['minArea'],
    }
  );

export type PropertyFilterQuery = z.infer<typeof propertyFilterSchema>;
