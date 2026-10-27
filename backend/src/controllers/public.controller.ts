import { Request, Response, NextFunction } from 'express';
import { Prisma, PublicationStatus } from '@prisma/client';
import { prisma } from '../config/database';
import { sendSuccess, AppError, ApiResponseMeta } from '../utils/api-response';
import { PropertyFilterQuery } from '../validators/public.validator';

// ==============================================================================
// 1. Search & Filter Published Properties (Paginated)
// ==============================================================================
export const getProperties = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const query = req.query as unknown as PropertyFilterQuery;
    const {
      purpose,
      category,
      city,
      area,
      minPrice,
      maxPrice,
      bedrooms,
      bathrooms,
      minArea,
      maxArea,
      areaUnit,
      q,
      featured,
      amenities,
      sortBy,
      page,
      limit,
    } = query;

    // Base filter: Only published properties are visible to the public
    const where: Prisma.PropertyWhereInput = {
      publicationStatus: PublicationStatus.PUBLISHED,
    };

    if (purpose) {
      where.purpose = purpose;
    }

    if (category) {
      where.category = {
        slug: category,
      };
    }

    if (city || area) {
      where.location = {};
      if (city) {
        where.location.city = { equals: city };
      }
      if (area) {
        where.location.OR = [
          { area: { contains: area } },
          { society: { contains: area } },
        ];
      }
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {};
      if (minPrice !== undefined) where.price.gte = minPrice;
      if (maxPrice !== undefined) where.price.lte = maxPrice;
    }

    if (bedrooms !== undefined) {
      where.bedrooms = { gte: bedrooms };
    }

    if (bathrooms !== undefined) {
      where.bathrooms = { gte: bathrooms };
    }

    if (minArea !== undefined || maxArea !== undefined) {
      where.areaSize = {};
      if (minArea !== undefined) where.areaSize.gte = minArea;
      if (maxArea !== undefined) where.areaSize.lte = maxArea;
    }

    if (areaUnit) {
      where.areaUnit = areaUnit;
    }

    if (q) {
      where.OR = [
        { title: { contains: q } },
        { address: { contains: q } },
        { referenceCode: { contains: q } },
        { location: { city: { contains: q } } },
        { location: { area: { contains: q } } },
        { location: { society: { contains: q } } },
      ];
    }

    if (featured) {
      where.isFeatured = true;
    }

    if (amenities && amenities.length > 0) {
      where.AND = amenities.map((slug) => ({ amenities: { some: { amenity: { slug } } } }));
    }

    // Determine sorting criteria
    let orderBy: Prisma.PropertyOrderByWithRelationInput = { createdAt: 'desc' };
    switch (sortBy) {
      case 'price_asc':
        orderBy = { price: 'asc' };
        break;
      case 'price_desc':
        orderBy = { price: 'desc' };
        break;
      case 'area_desc':
        orderBy = { areaSize: 'desc' };
        break;
      case 'newest':
      default:
        orderBy = { createdAt: 'desc' };
        break;
    }

    const skip = (page - 1) * limit;
    const take = limit;

    // Execute count and query concurrently
    const [total, properties] = await Promise.all([
      prisma.property.count({ where }),
      prisma.property.findMany({
        where,
        orderBy,
        skip,
        take,
        select: {
          id: true,
          referenceCode: true,
          slug: true,
          title: true,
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
          virtualTour3dUrl: true,
          createdAt: true,
          location: {
            select: {
              city: true,
              area: true,
              society: true,
              slug: true,
            },
          },
          category: {
            select: {
              name: true,
              slug: true,
              parentType: true,
              icon: true,
            },
          },
          images: {
            orderBy: [
              { isPrimary: 'desc' },
              { displayOrder: 'asc' },
            ],
            take: 1,
            select: {
              originalUrl: true,
              mediumUrl: true,
              thumbnailUrl: true,
              caption: true,
            },
          },
        },
      }),
    ]);

    // Format list entities with flattened primary thumbnail
    const formatted = properties.map((prop) => {
      const { images, ...rest } = prop;
      return {
        ...rest,
        thumbnail: images[0]?.thumbnailUrl || images[0]?.mediumUrl || images[0]?.originalUrl || null,
      };
    });

    const totalPages = Math.ceil(total / limit);
    const meta: ApiResponseMeta = {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    };

    sendSuccess(res, formatted, 'Properties retrieved successfully', 200, meta);
  } catch (err) {
    next(err);
  }
};

// ==============================================================================
// 2. Featured Showcase Properties
// ==============================================================================
export const getFeaturedProperties = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const featured = await prisma.property.findMany({
      where: {
        publicationStatus: PublicationStatus.PUBLISHED,
        isFeatured: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 6,
      select: {
        id: true,
        referenceCode: true,
        slug: true,
        title: true,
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
        virtualTour3dUrl: true,
        createdAt: true,
        location: {
          select: {
            city: true,
            area: true,
            society: true,
            slug: true,
          },
        },
        category: {
          select: {
            name: true,
            slug: true,
            parentType: true,
            icon: true,
          },
        },
        images: {
          orderBy: [
            { isPrimary: 'desc' },
            { displayOrder: 'asc' },
          ],
          take: 1,
          select: {
            originalUrl: true,
            mediumUrl: true,
            thumbnailUrl: true,
            caption: true,
          },
        },
      },
    });

    const formatted = featured.map((prop) => {
      const { images, ...rest } = prop;
      return {
        ...rest,
        thumbnail: images[0]?.thumbnailUrl || images[0]?.mediumUrl || images[0]?.originalUrl || null,
      };
    });

    sendSuccess(res, formatted, 'Featured properties retrieved successfully');
  } catch (err) {
    next(err);
  }
};

// ==============================================================================
// 3. Get Single Property by Slug (Full Details)
// ==============================================================================
export const getPropertyBySlug = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { slug } = req.params;

    if (!slug || typeof slug !== 'string') {
      throw new AppError('Property slug parameter is required', 400, 'INVALID_SLUG');
    }

    const property = await prisma.property.findFirst({
      where: {
        slug,
        publicationStatus: PublicationStatus.PUBLISHED,
      },
      select: {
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
        virtualTour3dUrl: true,
        createdAt: true,
        updatedAt: true,
        location: {
          select: {
            id: true,
            city: true,
            area: true,
            society: true,
            slug: true,
            latitude: true,
            longitude: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
            parentType: true,
            icon: true,
            description: true,
          },
        },
        development: {
          select: {
            id: true,
            name: true,
            slug: true,
            developerName: true,
            description: true,
            bannerImage: true,
          },
        },
        listingAgent: {
          select: {
            id: true,
            fullName: true,
            phone: true,
            avatarUrl: true,
            email: true,
          },
        },
        images: {
          orderBy: { displayOrder: 'asc' },
          select: {
            id: true,
            originalUrl: true,
            mediumUrl: true,
            thumbnailUrl: true,
            displayOrder: true,
            isPrimary: true,
            caption: true,
          },
        },
        amenities: {
          select: {
            amenity: {
              select: {
                id: true,
                name: true,
                slug: true,
                category: true,
                iconName: true,
              },
            },
          },
        },
      },
    });

    if (!property) {
      throw new AppError(`Property with slug '${slug}' was not found or is not currently published`, 404, 'PROPERTY_NOT_FOUND');
    }

    // Flatten amenities array
    const { amenities, ...rest } = property;
    const formatted = {
      ...rest,
      amenities: amenities.map((item) => item.amenity),
    };

    sendSuccess(res, formatted, 'Property details retrieved successfully');
  } catch (err) {
    next(err);
  }
};

// ==============================================================================
// 4. Public Locations Taxonomy with Published Counts
// ==============================================================================
export const getLocations = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const locations = await prisma.location.findMany({
      orderBy: [{ city: 'asc' }, { area: 'asc' }],
      select: {
        id: true,
        city: true,
        area: true,
        society: true,
        slug: true,
        latitude: true,
        longitude: true,
        _count: {
          select: {
            properties: {
              where: {
                publicationStatus: PublicationStatus.PUBLISHED,
              },
            },
          },
        },
      },
    });

    const formatted = locations.map((loc) => ({
      id: loc.id,
      city: loc.city,
      area: loc.area,
      society: loc.society,
      slug: loc.slug,
      latitude: loc.latitude,
      longitude: loc.longitude,
      propertyCount: loc._count.properties,
    }));

    sendSuccess(res, formatted, 'Locations retrieved successfully');
  } catch (err) {
    next(err);
  }
};

// ==============================================================================
// 5. Public Categories Taxonomy with Published Counts
// ==============================================================================
export const getCategories = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const categories = await prisma.propertyCategory.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        parentType: true,
        icon: true,
        description: true,
        _count: {
          select: {
            properties: {
              where: {
                publicationStatus: PublicationStatus.PUBLISHED,
              },
            },
          },
        },
      },
    });

    const formatted = categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      parentType: cat.parentType,
      icon: cat.icon,
      description: cat.description,
      propertyCount: cat._count.properties,
    }));

    sendSuccess(res, formatted, 'Property categories retrieved successfully');
  } catch (err) {
    next(err);
  }
};

// ==============================================================================
// 6. Public Amenities Taxonomy
// ==============================================================================
export const getAmenities = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const amenities = await prisma.amenity.findMany({
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        slug: true,
        category: true,
        iconName: true,
      },
    });

    sendSuccess(res, amenities, 'Amenities retrieved successfully');
  } catch (err) {
    next(err);
  }
};
