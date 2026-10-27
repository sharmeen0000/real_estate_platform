import { Request, Response, NextFunction } from 'express';
import { PublicationStatus } from '@prisma/client';
import { prisma } from '../config/database';
import { sendSuccess, AppError } from '../utils/api-response';

/** Developments that have at least one published property (empty projects are not shown publicly). */
export const listPublicDevelopments = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rows = await prisma.development.findMany({
      where: { properties: { some: { publicationStatus: PublicationStatus.PUBLISHED } } },
      orderBy: { name: 'asc' },
      select: {
        slug: true, name: true, developerName: true, description: true, bannerImage: true,
        _count: { select: { properties: { where: { publicationStatus: PublicationStatus.PUBLISHED } } } },
      },
    });
    sendSuccess(res, rows.map(({ _count, ...d }) => ({ ...d, propertyCount: _count.properties })), 'Developments retrieved');
  } catch (err) { next(err); }
};

export const getPublicDevelopment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const dev = await prisma.development.findFirst({
      where: { slug: req.params.slug, properties: { some: { publicationStatus: PublicationStatus.PUBLISHED } } },
      select: {
        slug: true, name: true, developerName: true, description: true, bannerImage: true,
        properties: {
          where: { publicationStatus: PublicationStatus.PUBLISHED },
          orderBy: { createdAt: 'desc' },
          take: 24,
          select: {
            id: true, referenceCode: true, slug: true, title: true, price: true, purpose: true, publicationStatus: true,
            availabilityStatus: true, bedrooms: true, bathrooms: true, areaSize: true, areaUnit: true, address: true,
            isFeatured: true, createdAt: true,
            location: { select: { city: true, area: true, society: true, slug: true } },
            category: { select: { name: true, slug: true, parentType: true } },
            images: { orderBy: [{ isPrimary: 'desc' }, { displayOrder: 'asc' }], take: 1, select: { originalUrl: true, mediumUrl: true, thumbnailUrl: true } },
          },
        },
      },
    });
    if (!dev) throw new AppError('Development not found', 404, 'DEVELOPMENT_NOT_FOUND');
    const { properties, ...rest } = dev;
    sendSuccess(res, {
      ...rest,
      properties: properties.map(({ images, ...p }) => ({ ...p, thumbnail: images[0]?.thumbnailUrl || images[0]?.mediumUrl || images[0]?.originalUrl || null })),
    }, 'Development retrieved');
  } catch (err) { next(err); }
};
