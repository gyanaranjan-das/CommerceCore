import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validate } from '../../middleware/validate';
import { PERMISSIONS } from '../../constants/permissions';
import { prisma } from '../../database/prisma';
import { AppError } from '../../utils/app-error';
import { sendSuccess } from '../../utils/api-response';
import { recordAuditLog } from '../activity-logs/audit.service';

const router = Router();
router.use(authenticate);

function slugify(str: string) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

const createCategorySchema = z.object({
  name: z.string().trim().min(1).max(150),
  slug: z.string().trim().min(1).max(180).optional(),
  description: z.string().optional(),
  parentId: z.string().uuid().nullable().optional(),
  imageUrl: z.string().url().nullable().optional(),
  isActive: z.boolean().optional(),
});

const updateCategorySchema = createCategorySchema.partial();

async function wouldCreateCycle(categoryId: string, newParentId: string): Promise<boolean> {
  if (categoryId === newParentId) return true;
  let currentId: string | null = newParentId;
  const visited = new Set<string>([categoryId]);
  while (currentId) {
    if (visited.has(currentId)) return true;
    visited.add(currentId);
    const parent: { parentId: string | null } | null = await prisma.category.findUnique({
      where: { id: currentId },
      select: { parentId: true },
    });
    currentId = parent?.parentId ?? null;
  }
  return false;
}

router.get('/', authorize(PERMISSIONS.CATEGORIES_READ), async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const categories = await prisma.category.findMany({
      where: {
        deletedAt: null,
        ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
      },
      orderBy: { name: 'asc' },
      include: {
        parent: { select: { id: true, name: true, slug: true } },
        _count: { select: { products: { where: { deletedAt: null } }, children: true } },
      },
    });
    return sendSuccess(res, categories, 'Categories retrieved successfully');
  } catch (err) {
    next(err);
  }
});

router.post('/', authorize(PERMISSIONS.CATEGORIES_CREATE), validate({ body: createCategorySchema }), async (req, res, next) => {
  try {
    const slug = req.body.slug || slugify(req.body.name);
    const category = await prisma.category.create({
      data: {
        name: req.body.name,
        slug,
        description: req.body.description,
        parentId: req.body.parentId ?? null,
        imageUrl: req.body.imageUrl ?? null,
        isActive: req.body.isActive ?? true,
      },
    });
    await recordAuditLog({
      userId: req.user!.id,
      action: 'CATEGORY_CREATED',
      module: 'categories',
      entityType: 'Category',
      entityId: category.id,
      newValues: category,
    });
    return sendSuccess(res, category, 'Category created successfully', 201);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authorize(PERMISSIONS.CATEGORIES_READ), async (req, res, next) => {
  try {
    const category = await prisma.category.findFirst({
      where: { id: String(req.params.id), deletedAt: null },
      include: {
        parent: true,
        children: { where: { deletedAt: null } },
        _count: { select: { products: true } },
      },
    });
    if (!category) throw new AppError('Category not found', 404);
    return sendSuccess(res, category, 'Category retrieved successfully');
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', authorize(PERMISSIONS.CATEGORIES_UPDATE), validate({ body: updateCategorySchema }), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.category.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError('Category not found', 404);

    if (req.body.parentId) {
      const cycle = await wouldCreateCycle(id, req.body.parentId);
      if (cycle) {
        throw new AppError('Circular category parent-child relationship is prohibited', 400);
      }
    }

    const updated = await prisma.category.update({
      where: { id },
      data: req.body,
    });

    await recordAuditLog({
      userId: req.user!.id,
      action: 'CATEGORY_UPDATED',
      module: 'categories',
      entityType: 'Category',
      entityId: id,
      oldValues: existing,
      newValues: updated,
    });

    return sendSuccess(res, updated, 'Category updated successfully');
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authorize(PERMISSIONS.CATEGORIES_DELETE), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.category.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError('Category not found', 404);

    const activeProducts = await prisma.product.count({
      where: { categoryId: id, deletedAt: null },
    });
    if (activeProducts > 0) {
      throw new AppError('Cannot archive category with active products', 409);
    }

    await prisma.category.update({
      where: { id },
      data: { isActive: false, deletedAt: new Date() },
    });

    return sendSuccess(res, null, 'Category archived successfully');
  } catch (err) {
    next(err);
  }
});

export default router;
