import { Prisma, ProductStatus, TransactionType } from '@prisma/client';
import { prisma } from '../../database/prisma';
import { AppError } from '../../utils/app-error';
import { buildPagination } from '../../utils/api-response';
import { recordAuditLog } from '../activity-logs/audit.service';

function slugify(str: string) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

async function resolveDefaultWarehouseId(tx: Prisma.TransactionClient, warehouseId?: string): Promise<string> {
  if (warehouseId) return warehouseId;
  const wh = await tx.warehouse.findFirst({ where: { isActive: true }, orderBy: { createdAt: 'asc' } });
  if (!wh) {
    const created = await tx.warehouse.create({
      data: { name: 'Main Warehouse', code: 'WH-MAIN', isActive: true },
    });
    return created.id;
  }
  return wh.id;
}

export async function listProducts(query: Record<string, unknown>) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const search = typeof query.search === 'string' ? query.search.trim() : '';
  const categoryId = typeof query.categoryId === 'string' && query.categoryId ? query.categoryId : undefined;
  const status = typeof query.status === 'string' && query.status ? (query.status as ProductStatus) : undefined;
  const minPrice = query.minPrice !== undefined && query.minPrice !== '' ? Number(query.minPrice) : undefined;
  const maxPrice = query.maxPrice !== undefined && query.maxPrice !== '' ? Number(query.maxPrice) : undefined;

  const sortField = ['name', 'basePrice', 'createdAt', 'updatedAt'].includes(String(query.sortBy))
    ? String(query.sortBy)
    : 'createdAt';
  const sortOrder = query.sortOrder === 'asc' ? 'asc' : 'desc';

  const where: Prisma.ProductWhereInput = {
    deletedAt: null,
    ...(categoryId ? { categoryId } : {}),
    ...(status ? { status } : {}),
    ...(minPrice !== undefined || maxPrice !== undefined
      ? {
          basePrice: {
            ...(minPrice !== undefined ? { gte: minPrice } : {}),
            ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
          },
        }
      : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { sku: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [total, items] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { [sortField]: sortOrder },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: 'asc' } },
        variants: true,
        inventories: {
          include: { warehouse: { select: { id: true, name: true, code: true } } },
        },
      },
    }),
  ]);

  return { items, meta: buildPagination(page, limit, total) };
}

export async function getProductById(id: string) {
  const product = await prisma.product.findFirst({
    where: { id, deletedAt: null },
    include: {
      category: true,
      images: { orderBy: { sortOrder: 'asc' } },
      variants: { include: { inventories: true } },
      inventories: {
        include: {
          warehouse: true,
          transactions: { orderBy: { createdAt: 'desc' }, take: 15, include: { user: { select: { firstName: true, lastName: true } } } },
        },
      },
    },
  });
  if (!product) throw new AppError('Product not found', 404);
  return product;
}

export async function createProduct(input: any, userId: string) {
  const category = await prisma.category.findFirst({
    where: { id: input.categoryId, deletedAt: null, isActive: true },
  });
  if (!category) throw new AppError('Active category not found', 400);

  const baseSlug = input.slug || slugify(input.name);
  const existingSlug = await prisma.product.findUnique({ where: { slug: baseSlug } });
  const slug = existingSlug ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

  return prisma.$transaction(async (tx) => {
    const product = await tx.product.create({
      data: {
        name: input.name,
        slug,
        description: input.description,
        sku: input.sku,
        categoryId: input.categoryId,
        basePrice: input.basePrice,
        costPrice: input.costPrice ?? null,
        status: input.status ?? ProductStatus.ACTIVE,
        ...(input.images?.length
          ? {
              images: {
                create: input.images.map((img: any, idx: number) => ({
                  url: img.url,
                  publicId: img.publicId,
                  altText: img.altText,
                  sortOrder: idx,
                  isPrimary: img.isPrimary ?? idx === 0,
                })),
              },
            }
          : {}),
      },
      include: { category: true, images: true },
    });

    const warehouseId = await resolveDefaultWarehouseId(tx, input.warehouseId);
    const inv = await tx.inventory.create({
      data: {
        productId: product.id,
        warehouseId,
        quantityOnHand: input.initialStock ?? 0,
        quantityReserved: 0,
        reorderLevel: input.reorderLevel ?? 10,
      },
    });

    if ((input.initialStock ?? 0) > 0) {
      await tx.inventoryTransaction.create({
        data: {
          inventoryId: inv.id,
          type: TransactionType.STOCK_IN,
          quantity: input.initialStock,
          previousQuantity: 0,
          newQuantity: input.initialStock,
          reason: 'Initial product stock',
          referenceType: 'PRODUCT_CREATE',
          referenceId: product.id,
          performedBy: userId,
        },
      });
    }

    await recordAuditLog({
      userId,
      action: 'PRODUCT_CREATED',
      module: 'products',
      entityType: 'Product',
      entityId: product.id,
      newValues: { name: product.name, sku: product.sku, basePrice: product.basePrice },
    }, tx);

    return product;
  });
}

export async function updateProduct(id: string, input: any, userId: string) {
  const existing = await prisma.product.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new AppError('Product not found', 404);

  return prisma.$transaction(async (tx) => {
    const updated = await tx.product.update({
      where: { id },
      data: input,
      include: { category: true, images: true, variants: true },
    });

    await recordAuditLog({
      userId,
      action: 'PRODUCT_UPDATED',
      module: 'products',
      entityType: 'Product',
      entityId: id,
      oldValues: { name: existing.name, basePrice: existing.basePrice, status: existing.status },
      newValues: { name: updated.name, basePrice: updated.basePrice, status: updated.status },
    }, tx);

    return updated;
  });
}

export async function archiveProduct(id: string, userId: string) {
  const existing = await prisma.product.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new AppError('Product not found', 404);

  return prisma.$transaction(async (tx) => {
    await tx.product.update({
      where: { id },
      data: { status: ProductStatus.ARCHIVED, deletedAt: new Date() },
    });

    await recordAuditLog({
      userId,
      action: 'PRODUCT_ARCHIVED',
      module: 'products',
      entityType: 'Product',
      entityId: id,
    }, tx);
  });
}

export async function createVariant(productId: string, input: any, userId: string) {
  const product = await prisma.product.findFirst({ where: { id: productId, deletedAt: null } });
  if (!product) throw new AppError('Product not found', 404);

  return prisma.$transaction(async (tx) => {
    const variant = await tx.productVariant.create({
      data: {
        productId,
        name: input.name,
        sku: input.sku,
        attributes: input.attributes,
        price: input.price,
        isActive: input.isActive ?? true,
      },
    });

    const warehouseId = await resolveDefaultWarehouseId(tx);
    const inv = await tx.inventory.create({
      data: {
        variantId: variant.id,
        warehouseId,
        quantityOnHand: input.initialStock ?? 0,
        quantityReserved: 0,
        reorderLevel: input.reorderLevel ?? 10,
      },
    });

    if ((input.initialStock ?? 0) > 0) {
      await tx.inventoryTransaction.create({
        data: {
          inventoryId: inv.id,
          type: TransactionType.STOCK_IN,
          quantity: input.initialStock,
          previousQuantity: 0,
          newQuantity: input.initialStock,
          reason: 'Initial variant stock',
          referenceType: 'VARIANT_CREATE',
          referenceId: variant.id,
          performedBy: userId,
        },
      });
    }

    return variant;
  });
}

export async function updateVariant(productId: string, variantId: string, input: any) {
  const variant = await prisma.productVariant.findFirst({ where: { id: variantId, productId } });
  if (!variant) throw new AppError('Product variant not found', 404);
  return prisma.productVariant.update({ where: { id: variantId }, data: input });
}

export async function addProductImage(productId: string, input: any) {
  const product = await prisma.product.findFirst({ where: { id: productId, deletedAt: null } });
  if (!product) throw new AppError('Product not found', 404);
  return prisma.productImage.create({
    data: { productId, ...input },
  });
}

export async function removeProductImage(productId: string, imageId: string) {
  const img = await prisma.productImage.findFirst({ where: { id: imageId, productId } });
  if (!img) throw new AppError('Product image not found', 404);
  await prisma.productImage.delete({ where: { id: imageId } });
}
