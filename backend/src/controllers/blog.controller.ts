import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { Prisma, PublicationStatus } from '@prisma/client';
import { prisma } from '../config/database';
import { sendSuccess, AppError } from '../utils/api-response';

const slugify = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

const normalise = (body: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(body).map(([k, v]) => [k, typeof v === 'string' && v === '' ? null : v]));

const adminSelect = {
  id: true, slug: true, title: true, excerpt: true, content: true, coverImage: true, category: true, status: true,
  metaTitle: true, metaDescription: true, publishedAt: true, createdAt: true, updatedAt: true,
  author: { select: { id: true, fullName: true } },
} satisfies Prisma.BlogPostSelect;

const cardSelect = {
  slug: true, title: true, excerpt: true, coverImage: true, category: true, publishedAt: true,
  author: { select: { fullName: true } },
} satisfies Prisma.BlogPostSelect;

// ------------------------------------------------------------------ Admin

export const listPosts = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { search, status, page, limit } = req.query as unknown as { search?: string; status?: PublicationStatus; page: number; limit: number };
    const where: Prisma.BlogPostWhereInput = {};
    if (status) where.status = status;
    if (search) where.title = { contains: search };
    const [total, rows] = await Promise.all([
      prisma.blogPost.count({ where }),
      prisma.blogPost.findMany({ where, orderBy: { updatedAt: 'desc' }, skip: (page - 1) * limit, take: limit, select: adminSelect }),
    ]);
    const totalPages = Math.ceil(total / limit);
    sendSuccess(res, rows, 'Articles retrieved', 200, { page, limit, total, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 });
  } catch (err) { next(err); }
};

export const getPost = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const post = await prisma.blogPost.findUnique({ where: { id: req.params.id }, select: adminSelect });
    if (!post) throw new AppError('Article not found', 404, 'RESOURCE_NOT_FOUND');
    sendSuccess(res, post, 'Article retrieved');
  } catch (err) { next(err); }
};

export const createPost = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = normalise(req.body) as { title: string };
    let slug = slugify(data.title) || 'article';
    if (await prisma.blogPost.findUnique({ where: { slug }, select: { id: true } })) slug = `${slug}-${crypto.randomBytes(2).toString('hex')}`;
    const post = await prisma.blogPost.create({ data: { ...(data as Prisma.BlogPostUncheckedCreateInput), slug, authorId: req.user!.id, status: PublicationStatus.DRAFT }, select: adminSelect });
    await prisma.auditLog.create({ data: { userId: req.user!.id, action: 'BLOG_CREATED', entityName: 'BlogPost', entityId: post.id, ipAddress: req.ip } });
    sendSuccess(res, post, 'Draft article created', 201);
  } catch (err) { next(err); }
};

export const updatePost = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!(await prisma.blogPost.findUnique({ where: { id: req.params.id }, select: { id: true } }))) throw new AppError('Article not found', 404, 'RESOURCE_NOT_FOUND');
    const post = await prisma.blogPost.update({ where: { id: req.params.id }, data: normalise(req.body) as Prisma.BlogPostUpdateInput, select: adminSelect });
    sendSuccess(res, post, 'Article saved');
  } catch (err) { next(err); }
};

export const setPostStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const existing = await prisma.blogPost.findUnique({ where: { id: req.params.id }, select: { id: true, status: true, publishedAt: true, excerpt: true } });
    if (!existing) throw new AppError('Article not found', 404, 'RESOURCE_NOT_FOUND');
    const { status } = req.body as { status: PublicationStatus };
    const post = await prisma.blogPost.update({
      where: { id: existing.id },
      data: { status, publishedAt: status === PublicationStatus.PUBLISHED ? existing.publishedAt ?? new Date() : existing.publishedAt },
      select: adminSelect,
    });
    await prisma.auditLog.create({ data: { userId: req.user!.id, action: 'BLOG_STATUS_CHANGED', entityName: 'BlogPost', entityId: existing.id, oldValues: { status: existing.status }, newValues: { status }, ipAddress: req.ip } });
    sendSuccess(res, post, 'Article status updated');
  } catch (err) { next(err); }
};

// ----------------------------------------------------------------- Public

export const listPublicPosts = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { category, page, limit } = req.query as unknown as { category?: string; page: number; limit: number };
    const where: Prisma.BlogPostWhereInput = { status: PublicationStatus.PUBLISHED, ...(category ? { category } : {}) };
    const [total, rows] = await Promise.all([
      prisma.blogPost.count({ where }),
      prisma.blogPost.findMany({ where, orderBy: { publishedAt: 'desc' }, skip: (page - 1) * limit, take: limit, select: cardSelect }),
    ]);
    const totalPages = Math.ceil(total / limit);
    sendSuccess(res, rows, 'Articles retrieved', 200, { page, limit, total, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 });
  } catch (err) { next(err); }
};

export const getPublicPost = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const post = await prisma.blogPost.findFirst({
      where: { slug: req.params.slug, status: PublicationStatus.PUBLISHED },
      select: { ...cardSelect, content: true, metaTitle: true, metaDescription: true, updatedAt: true },
    });
    if (!post) throw new AppError('Article not found', 404, 'ARTICLE_NOT_FOUND');
    sendSuccess(res, post, 'Article retrieved');
  } catch (err) { next(err); }
};
