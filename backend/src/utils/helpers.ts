import { Role } from '@prisma/client';

/** URL-safe slug: lower case, letters/digits separated by single hyphens, max 80 characters. */
export const slugify = (text: string): string =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

/** ADMIN and SUPER_ADMIN may manage everything; agents are limited to their own records. */
export const isAdminRole = (role: Role): boolean => role === Role.ADMIN || role === Role.SUPER_ADMIN;
