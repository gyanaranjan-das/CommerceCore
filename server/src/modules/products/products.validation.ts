import { ProductStatus } from '@prisma/client';
import { z } from 'zod';

export const createProductSchema = z.object({
  name: z.string().trim().min(1).max(255),
  slug: z.string().trim().min(1).max(255).optional(),
  description: z.string().optional(),
  sku: z.string().trim().min(1).max(100),
  categoryId: z.string().uuid(),
  basePrice: z.coerce.number().nonnegative(),
  costPrice: z.coerce.number().nonnegative().nullable().optional(),
  status: z.nativeEnum(ProductStatus).default(ProductStatus.ACTIVE),
  initialStock: z.coerce.number().int().nonnegative().default(0),
  reorderLevel: z.coerce.number().int().nonnegative().default(10),
  warehouseId: z.string().uuid().optional(),
  images: z
    .array(
      z.object({
        url: z.string().min(1),
        publicId: z.string().min(1),
        altText: z.string().optional(),
        isPrimary: z.boolean().optional(),
      })
    )
    .optional(),
});

export const updateProductSchema = z.object({
  name: z.string().trim().min(1).max(255).optional(),
  description: z.string().nullable().optional(),
  sku: z.string().trim().min(1).max(100).optional(),
  categoryId: z.string().uuid().optional(),
  basePrice: z.coerce.number().nonnegative().optional(),
  costPrice: z.coerce.number().nonnegative().nullable().optional(),
  status: z.nativeEnum(ProductStatus).optional(),
});

export const createVariantSchema = z.object({
  name: z.string().trim().min(1).max(150),
  sku: z.string().trim().min(1).max(100),
  attributes: z.record(z.string(), z.any()),
  price: z.coerce.number().nonnegative(),
  isActive: z.boolean().default(true),
  initialStock: z.coerce.number().int().nonnegative().default(0),
  reorderLevel: z.coerce.number().int().nonnegative().default(10),
});

export const updateVariantSchema = createVariantSchema.partial().omit({ initialStock: true, reorderLevel: true });

export const addImageSchema = z.object({
  url: z.string().min(1),
  publicId: z.string().min(1),
  altText: z.string().optional(),
  sortOrder: z.number().int().optional(),
  isPrimary: z.boolean().optional(),
});
