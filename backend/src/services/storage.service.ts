import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';
import sharp from 'sharp';
import { env } from '../config/environment';
import { AppError } from '../utils/api-response';

export const uploadsRoot = (): string => path.resolve(process.cwd(), env.UPLOAD_DIR);

const ALLOWED_FORMATS = new Set(['jpeg', 'png', 'webp']);

export interface StoredImage {
  originalUrl: string;
  mediumUrl: string;
  thumbnailUrl: string;
}

/**
 * Validates the real file signature (sharp decodes the bytes, so a renamed .exe fails),
 * then writes optimized WebP variants under uploads/properties/<propertyId>/.
 */
export const storePropertyImage = async (propertyId: string, buffer: Buffer): Promise<StoredImage> => {
  let format: string | undefined;
  try {
    format = (await sharp(buffer).metadata()).format;
  } catch {
    throw new AppError('File is not a valid image', 400, 'INVALID_IMAGE');
  }
  if (!format || !ALLOWED_FORMATS.has(format)) {
    throw new AppError('Only JPEG, PNG or WebP images are allowed', 400, 'INVALID_IMAGE');
  }

  const dir = path.join(uploadsRoot(), 'properties', propertyId);
  await fs.mkdir(dir, { recursive: true });
  const id = crypto.randomUUID();
  const base = sharp(buffer).rotate(); // honour EXIF orientation, strips metadata on output

  await Promise.all([
    base.clone().resize({ width: 1920, withoutEnlargement: true }).webp({ quality: 82 }).toFile(path.join(dir, `${id}-large.webp`)),
    base.clone().resize({ width: 800, withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(dir, `${id}-medium.webp`)),
    base.clone().resize({ width: 400, withoutEnlargement: true }).webp({ quality: 78 }).toFile(path.join(dir, `${id}-thumb.webp`)),
  ]);

  const prefix = `/uploads/properties/${propertyId}/${id}`;
  return { originalUrl: `${prefix}-large.webp`, mediumUrl: `${prefix}-medium.webp`, thumbnailUrl: `${prefix}-thumb.webp` };
};

/** Deletes a stored file by its public URL; refuses anything that resolves outside the uploads root. */
export const removeStoredFile = async (publicUrl: string | null | undefined): Promise<void> => {
  if (!publicUrl || !publicUrl.startsWith('/uploads/')) return;
  const root = uploadsRoot();
  const target = path.resolve(root, publicUrl.replace(/^\/uploads\//, ''));
  if (!target.startsWith(root + path.sep)) return; // path traversal guard
  await fs.rm(target, { force: true });
};
