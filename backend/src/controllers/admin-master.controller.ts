import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { prisma } from '../config/database';
import { sendSuccess, AppError } from '../utils/api-response';

const slugify = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

const isPrismaError = (err: unknown, code: string): boolean =>
  typeof err === 'object' && err !== null && 'code' in err && (err as { code: string }).code === code;

/** Translate common Prisma failures into friendly API errors. */
const guard = async <T>(fn: () => Promise<T>): Promise<T> => {
  try {
    return await fn();
  } catch (err) {
    if (isPrismaError(err, 'P2002')) throw new AppError('A record with this name already exists', 409, 'DUPLICATE');
    if (isPrismaError(err, 'P2025')) throw new AppError('Record not found', 404, 'RESOURCE_NOT_FOUND');
    if (isPrismaError(err, 'P2003')) throw new AppError('This record is in use and cannot be deleted', 409, 'IN_USE');
    throw err;
  }
};

// ----------------------------------------------------------------- Master data

export const createLocation = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { city, area, society, latitude, longitude } = req.body;
    const slug = slugify([city, area, society].filter(Boolean).join(' '));
    const row = await guard(() => prisma.location.create({ data: { city, area, society: society || null, latitude, longitude, slug } }));
    sendSuccess(res, row, 'Location created', 201);
  } catch (err) { next(err); }
};

export const updateLocation = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const row = await guard(() => prisma.location.update({ where: { id: req.params.id }, data: req.body }));
    sendSuccess(res, row, 'Location updated');
  } catch (err) { next(err); }
};

export const deleteLocation = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await guard(() => prisma.location.delete({ where: { id: req.params.id } }));
    sendSuccess(res, null, 'Location deleted');
  } catch (err) { next(err); }
};

export const createCategory = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const row = await guard(() => prisma.propertyCategory.create({ data: { ...req.body, slug: slugify(req.body.name) } }));
    sendSuccess(res, row, 'Category created', 201);
  } catch (err) { next(err); }
};

export const updateCategory = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const row = await guard(() => prisma.propertyCategory.update({ where: { id: req.params.id }, data: req.body }));
    sendSuccess(res, row, 'Category updated');
  } catch (err) { next(err); }
};

export const deleteCategory = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await guard(() => prisma.propertyCategory.delete({ where: { id: req.params.id } }));
    sendSuccess(res, null, 'Category deleted');
  } catch (err) { next(err); }
};

export const createAmenity = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const row = await guard(() => prisma.amenity.create({ data: { ...req.body, slug: slugify(req.body.name) } }));
    sendSuccess(res, row, 'Amenity created', 201);
  } catch (err) { next(err); }
};

export const updateAmenity = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const row = await guard(() => prisma.amenity.update({ where: { id: req.params.id }, data: req.body }));
    sendSuccess(res, row, 'Amenity updated');
  } catch (err) { next(err); }
};

export const deleteAmenity = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const used = await prisma.propertyAmenityMapping.count({ where: { amenityId: req.params.id } });
    if (used > 0) throw new AppError(`This amenity is used by ${used} propert${used === 1 ? 'y' : 'ies'} and cannot be deleted`, 409, 'IN_USE');
    await guard(() => prisma.amenity.delete({ where: { id: req.params.id } }));
    sendSuccess(res, null, 'Amenity deleted');
  } catch (err) { next(err); }
};

export const createDevelopment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const row = await guard(() => prisma.development.create({ data: { ...req.body, slug: slugify(req.body.name) } }));
    sendSuccess(res, row, 'Development created', 201);
  } catch (err) { next(err); }
};

export const updateDevelopment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const row = await guard(() => prisma.development.update({ where: { id: req.params.id }, data: req.body }));
    sendSuccess(res, row, 'Development updated');
  } catch (err) { next(err); }
};

export const deleteDevelopment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const used = await prisma.property.count({ where: { developmentId: req.params.id } });
    if (used > 0) throw new AppError(`This development has ${used} propert${used === 1 ? 'y' : 'ies'} and cannot be deleted`, 409, 'IN_USE');
    await guard(() => prisma.development.delete({ where: { id: req.params.id } }));
    sendSuccess(res, null, 'Development deleted');
  } catch (err) { next(err); }
};

// ------------------------------------------------------------------ Staff users

const userSelect = { id: true, email: true, fullName: true, phone: true, role: true, isActive: true, createdAt: true } as const;
const rank: Record<Role, number> = { AGENT: 1, ADMIN: 2, SUPER_ADMIN: 3 };

/** Callers may only manage accounts strictly below their own rank (SUPER_ADMIN may manage everyone). */
const canManage = (actor: Role, target: Role): boolean => actor === Role.SUPER_ADMIN || rank[target] < rank[actor];

export const listUsers = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const users = await prisma.user.findMany({ orderBy: [{ role: 'asc' }, { fullName: 'asc' }], select: userSelect });
    sendSuccess(res, users, 'Users retrieved');
  } catch (err) { next(err); }
};

export const createUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { password, role, ...rest } = req.body as { password: string; role: Role; email: string; fullName: string; phone?: string | null };
    if (!canManage(req.user!.role, role)) throw new AppError('You cannot create an account with this role', 403, 'FORBIDDEN');
    const user = await guard(async () => prisma.user.create({ data: { ...rest, role, passwordHash: await bcrypt.hash(password, 12) }, select: userSelect }));
    await prisma.auditLog.create({ data: { userId: req.user!.id, action: 'USER_CREATED', entityName: 'User', entityId: user.id, newValues: { role }, ipAddress: req.ip } });
    sendSuccess(res, user, 'Staff account created', 201);
  } catch (err) { next(err); }
};

export const updateUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const target = await prisma.user.findUnique({ where: { id: req.params.id }, select: userSelect });
    if (!target) throw new AppError('User not found', 404, 'RESOURCE_NOT_FOUND');
    const actor = req.user!;
    const { password, ...changes } = req.body as { password?: string; role?: Role; isActive?: boolean; fullName?: string; phone?: string | null };

    const isSelf = target.id === actor.id;
    if (!isSelf && !canManage(actor.role, target.role)) throw new AppError('You cannot modify this account', 403, 'FORBIDDEN');
    if (isSelf && (changes.role !== undefined || changes.isActive !== undefined)) throw new AppError('You cannot change your own role or status', 400, 'VALIDATION_ERROR');
    if (changes.role && !canManage(actor.role, changes.role)) throw new AppError('You cannot assign this role', 403, 'FORBIDDEN');

    // Never leave the system without an active super administrator
    const losingSuper = target.role === Role.SUPER_ADMIN && ((changes.role && changes.role !== Role.SUPER_ADMIN) || changes.isActive === false);
    if (losingSuper) {
      const others = await prisma.user.count({ where: { role: Role.SUPER_ADMIN, isActive: true, id: { not: target.id } } });
      if (others === 0) throw new AppError('At least one active super administrator is required', 409, 'LAST_SUPER_ADMIN');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({ where: { id: target.id }, data: { ...changes, ...(password ? { passwordHash: await bcrypt.hash(password, 12) } : {}) }, select: userSelect });
      // Deactivation or password reset invalidates every active session for that account
      if (changes.isActive === false || password) await tx.refreshToken.updateMany({ where: { userId: target.id, isRevoked: false }, data: { isRevoked: true } });
      await tx.auditLog.create({ data: { userId: actor.id, action: 'USER_UPDATED', entityName: 'User', entityId: target.id, oldValues: { role: target.role, isActive: target.isActive }, newValues: { ...changes, passwordChanged: !!password }, ipAddress: req.ip } });
      return user;
    });
    sendSuccess(res, updated, 'Account updated');
  } catch (err) { next(err); }
};
