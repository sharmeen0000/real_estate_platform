import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { Prisma, PublicationStatus, Role } from '@prisma/client';
import { prisma } from '../config/database';
import { sendSuccess, AppError } from '../utils/api-response';
import { storePropertyImage, removeStoredFile } from '../services/storage.service';
import { notifyStaff, makeReference } from '../services/notification.service';

const slugify = (text: string): string =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

const isAdminRole = (role: Role): boolean => role === Role.ADMIN || role === Role.SUPER_ADMIN;

const adminSelect = {
  id: true,
  referenceCode: true,
  slug: true,
  title: true,
  description: true,
  price: true,
  purpose: true,
  publicationStatus: true,
  availabilityStatus: true,
  bedrooms: true,
  bathrooms: true,
  areaSize: true,
  areaUnit: true,
  address: true,
  isFeatured: true,
  locationId: true,
  categoryId: true,
  developmentId: true,
  listingAgentId: true,
  createdAt: true,
  updatedAt: true,
  location: { select: { city: true, area: true, society: true } },
  category: { select: { name: true, slug: true } },
  listingAgent: { select: { id: true, fullName: true } },
  images: { orderBy: [{ isPrimary: 'desc' as const }, { displayOrder: 'asc' as const }], select: { id: true, originalUrl: true, mediumUrl: true, thumbnailUrl: true, displayOrder: true, isPrimary: true, caption: true } },
  amenities: { select: { amenityId: true } },
  _count: { select: { leads: true } },
} satisfies Prisma.PropertySelect;

/** Agents may only touch properties they list; admins may touch all. */
const loadAccessible = async (req: Request, id: string) => {
  const property = await prisma.property.findUnique({ where: { id }, select: { id: true, title: true, listingAgentId: true, publicationStatus: true } });
  if (!property) throw new AppError('Property not found', 404, 'RESOURCE_NOT_FOUND');
  if (!isAdminRole(req.user!.role) && property.listingAgentId !== req.user!.id) {
    throw new AppError('You do not have access to this property', 403, 'FORBIDDEN');
  }
  return property;
};

const flatten = <T extends { amenities: { amenityId: string }[] }>(p: T) => ({ ...p, amenityIds: p.amenities.map((a) => a.amenityId) });

export const listProperties = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { search, publicationStatus, availabilityStatus, page, limit } = req.query as unknown as {
      search?: string; publicationStatus?: PublicationStatus; availabilityStatus?: Prisma.EnumAvailabilityStatusFilter['equals']; page: number; limit: number;
    };
    const where: Prisma.PropertyWhereInput = {};
    if (!isAdminRole(req.user!.role)) where.listingAgentId = req.user!.id;
    if (publicationStatus) where.publicationStatus = publicationStatus;
    if (availabilityStatus) where.availabilityStatus = availabilityStatus;
    if (search) {
      where.OR = [{ title: { contains: search } }, { referenceCode: { contains: search } }, { address: { contains: search } }];
    }
    const [total, rows] = await Promise.all([
      prisma.property.count({ where }),
      prisma.property.findMany({ where, orderBy: { updatedAt: 'desc' }, skip: (page - 1) * limit, take: limit, select: adminSelect }),
    ]);
    const totalPages = Math.ceil(total / limit);
    sendSuccess(res, rows.map(flatten), 'Properties retrieved', 200, { page, limit, total, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 });
  } catch (err) {
    next(err);
  }
};

export const getProperty = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await loadAccessible(req, req.params.id);
    const property = await prisma.property.findUniqueOrThrow({ where: { id: req.params.id }, select: adminSelect });
    sendSuccess(res, flatten(property), 'Property retrieved');
  } catch (err) {
    next(err);
  }
};

export const createProperty = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { amenityIds, ...data } = req.body;
    const [location, category] = await Promise.all([
      prisma.location.findUnique({ where: { id: data.locationId }, select: { id: true } }),
      prisma.propertyCategory.findUnique({ where: { id: data.categoryId }, select: { id: true } }),
    ]);
    if (!location || !category) throw new AppError('Invalid location or category', 400, 'VALIDATION_ERROR', { locationId: ['Invalid location or category'] });

    const created = await prisma.property.create({
      data: {
        ...data,
        slug: `${slugify(data.title)}-${crypto.randomBytes(3).toString('hex')}`,
        referenceCode: makeReference('PK'),
        publicationStatus: PublicationStatus.DRAFT, // publishing is a separate, authorised action
        listingAgentId: req.user!.id,
        amenities: { create: (amenityIds as string[]).map((amenityId) => ({ amenityId })) },
      },
      select: adminSelect,
    });
    await prisma.auditLog.create({ data: { userId: req.user!.id, action: 'PROPERTY_CREATED', entityName: 'Property', entityId: created.id, ipAddress: req.ip } });
    sendSuccess(res, flatten(created), 'Draft property created', 201);
  } catch (err) {
    next(err);
  }
};

export const updateProperty = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await loadAccessible(req, req.params.id);
    const { amenityIds, ...data } = req.body as { amenityIds?: string[] } & Prisma.PropertyUncheckedUpdateInput;
    const updated = await prisma.$transaction(async (tx) => {
      if (amenityIds) {
        await tx.propertyAmenityMapping.deleteMany({ where: { propertyId: req.params.id } });
        await tx.propertyAmenityMapping.createMany({ data: amenityIds.map((amenityId) => ({ propertyId: req.params.id, amenityId })) });
      }
      return tx.property.update({ where: { id: req.params.id }, data, select: adminSelect });
    });
    await prisma.auditLog.create({ data: { userId: req.user!.id, action: 'PROPERTY_UPDATED', entityName: 'Property', entityId: req.params.id, ipAddress: req.ip } });
    sendSuccess(res, flatten(updated), 'Property updated');
  } catch (err) {
    next(err);
  }
};

export const updatePropertyStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const existing = await loadAccessible(req, req.params.id);
    const { publicationStatus, availabilityStatus, isFeatured } = req.body as {
      publicationStatus?: PublicationStatus; availabilityStatus?: Prisma.PropertyUpdateInput['availabilityStatus']; isFeatured?: boolean;
    };
    // Publishing, archiving and featuring are restricted to admins
    if ((publicationStatus || isFeatured !== undefined) && !isAdminRole(req.user!.role)) {
      throw new AppError('Only administrators can publish, archive or feature properties', 403, 'FORBIDDEN');
    }
    if (publicationStatus === PublicationStatus.PUBLISHED) {
      const imageCount = await prisma.propertyImage.count({ where: { propertyId: existing.id } });
      if (imageCount === 0) throw new AppError('Add at least one image before publishing', 400, 'VALIDATION_ERROR', { images: ['Add at least one image before publishing'] });
    }
    const updated = await prisma.property.update({
      where: { id: existing.id },
      data: { publicationStatus, availabilityStatus, isFeatured },
      select: adminSelect,
    });
    await prisma.$transaction(async (tx) => {
      await tx.auditLog.create({ data: { userId: req.user!.id, action: 'PROPERTY_STATUS_CHANGED', entityName: 'Property', entityId: existing.id, oldValues: { publicationStatus: existing.publicationStatus }, newValues: { publicationStatus, availabilityStatus, isFeatured }, ipAddress: req.ip } });
      if (publicationStatus === PublicationStatus.PUBLISHED && existing.publicationStatus !== PublicationStatus.PUBLISHED) {
        await notifyStaff(tx, { title: 'Property published', message: `${existing.title} is now live on the website.`, actionUrl: `/admin/properties/${existing.id}` });
      }
    });
    sendSuccess(res, flatten(updated), 'Property status updated');
  } catch (err) {
    next(err);
  }
};

/** "Delete" archives the listing; referenced records are never hard deleted. */
export const archiveProperty = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const existing = await loadAccessible(req, req.params.id);
    if (!isAdminRole(req.user!.role)) throw new AppError('Only administrators can archive properties', 403, 'FORBIDDEN');
    await prisma.property.update({ where: { id: existing.id }, data: { publicationStatus: PublicationStatus.ARCHIVED } });
    await prisma.auditLog.create({ data: { userId: req.user!.id, action: 'PROPERTY_ARCHIVED', entityName: 'Property', entityId: existing.id, ipAddress: req.ip } });
    sendSuccess(res, null, 'Property archived');
  } catch (err) {
    next(err);
  }
};

export const uploadImages = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const property = await loadAccessible(req, req.params.id);
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    if (files.length === 0) throw new AppError('Select at least one image', 400, 'VALIDATION_ERROR', { images: ['Select at least one image'] });

    const existingCount = await prisma.propertyImage.count({ where: { propertyId: property.id } });
    if (existingCount + files.length > 20) throw new AppError('A property can have at most 20 images', 400, 'VALIDATION_ERROR');

    const stored = [];
    for (const file of files) stored.push(await storePropertyImage(property.id, file.buffer));

    const created = await prisma.$transaction(
      stored.map((s, i) =>
        prisma.propertyImage.create({
          data: { propertyId: property.id, ...s, displayOrder: existingCount + i, isPrimary: existingCount === 0 && i === 0 },
        })
      )
    );
    sendSuccess(res, created, 'Images uploaded', 201);
  } catch (err) {
    next(err);
  }
};

export const updateImage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const property = await loadAccessible(req, req.params.id);
    const image = await prisma.propertyImage.findFirst({ where: { id: req.params.imageId, propertyId: property.id } });
    if (!image) throw new AppError('Image not found', 404, 'RESOURCE_NOT_FOUND');
    const { isPrimary, caption, displayOrder } = req.body as { isPrimary?: boolean; caption?: string | null; displayOrder?: number };
    const updated = await prisma.$transaction(async (tx) => {
      if (isPrimary) await tx.propertyImage.updateMany({ where: { propertyId: property.id }, data: { isPrimary: false } });
      return tx.propertyImage.update({ where: { id: image.id }, data: { isPrimary, caption, displayOrder } });
    });
    sendSuccess(res, updated, 'Image updated');
  } catch (err) {
    next(err);
  }
};

export const deleteImage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const property = await loadAccessible(req, req.params.id);
    const image = await prisma.propertyImage.findFirst({ where: { id: req.params.imageId, propertyId: property.id } });
    if (!image) throw new AppError('Image not found', 404, 'RESOURCE_NOT_FOUND');
    await prisma.propertyImage.delete({ where: { id: image.id } });
    if (image.isPrimary) {
      const next = await prisma.propertyImage.findFirst({ where: { propertyId: property.id }, orderBy: { displayOrder: 'asc' } });
      if (next) await prisma.propertyImage.update({ where: { id: next.id }, data: { isPrimary: true } });
    }
    await Promise.all([removeStoredFile(image.originalUrl), removeStoredFile(image.mediumUrl), removeStoredFile(image.thumbnailUrl)]);
    sendSuccess(res, null, 'Image removed');
  } catch (err) {
    next(err);
  }
};
