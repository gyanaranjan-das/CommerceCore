import { AdjustmentType } from '@prisma/client';
import { z } from 'zod';

export const stockInSchema = z.object({
  inventoryId: z.string().uuid(),
  quantity: z.coerce.number().int().positive(),
  reason: z.string().trim().min(2).max(500).default('Stock replenishment'),
  referenceType: z.string().max(100).optional(),
  referenceId: z.string().uuid().optional(),
});

export const adjustmentSchema = z.object({
  inventoryId: z.string().uuid(),
  adjustmentType: z.nativeEnum(AdjustmentType),
  quantity: z.coerce.number().int().nonnegative(),
  reason: z.string().trim().min(3, 'Adjustment reason is required').max(500),
  reorderLevel: z.coerce.number().int().nonnegative().optional(),
});

export const transferSchema = z.object({
  sourceInventoryId: z.string().uuid(),
  destinationWarehouseId: z.string().uuid(),
  quantity: z.coerce.number().int().positive(),
  reason: z.string().trim().min(2).max(500).default('Warehouse stock transfer'),
});
