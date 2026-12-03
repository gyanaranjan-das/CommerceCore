import {
  AdjustmentType,
  AlertStatus,
  NotificationType,
  Prisma,
  StockAlertType,
  TransactionType,
} from '@prisma/client';
import { prisma } from '../../database/prisma';
import { AppError } from '../../utils/app-error';
import { buildPagination } from '../../utils/api-response';
import { recordAuditLog } from '../activity-logs/audit.service';
import { createAndDispatchNotification } from '../../services/notification.service';
import { getIO } from '../../sockets/socket.server';
import { SOCKET_EVENTS } from '../../sockets/socket.events';

function computeAvailable(inv: { quantityOnHand: number; quantityReserved: number }) {
  return inv.quantityOnHand - inv.quantityReserved;
}

async function evaluateStockAlerts(
  tx: Prisma.TransactionClient,
  inventoryId: string
): Promise<{ alertType?: NotificationType; sku?: string; name?: string; available: number } | null> {
  const inv = await tx.inventory.findUnique({
    where: { id: inventoryId },
    include: {
      product: { select: { name: true, sku: true } },
      variant: { select: { name: true, sku: true, product: { select: { name: true } } } },
    },
  });
  if (!inv) return null;

  const available = computeAvailable(inv);
  const label = inv.variant
    ? `${inv.variant.product.name} (${inv.variant.name})`
    : inv.product?.name ?? 'Unknown Item';
  const sku = inv.variant?.sku ?? inv.product?.sku ?? '';

  if (available <= 0) {
    await tx.stockAlert.updateMany({
      where: { inventoryId, status: AlertStatus.ACTIVE },
      data: { status: AlertStatus.RESOLVED, resolvedAt: new Date() },
    });
    await tx.stockAlert.create({
      data: { inventoryId, alertType: StockAlertType.OUT_OF_STOCK, status: AlertStatus.ACTIVE },
    });
    return { alertType: NotificationType.OUT_OF_STOCK, sku, name: label, available };
  }

  if (available <= inv.reorderLevel) {
    const existingActive = await tx.stockAlert.findFirst({
      where: { inventoryId, alertType: StockAlertType.LOW_STOCK, status: AlertStatus.ACTIVE },
    });
    if (!existingActive) {
      await tx.stockAlert.create({
        data: { inventoryId, alertType: StockAlertType.LOW_STOCK, status: AlertStatus.ACTIVE },
      });
      return { alertType: NotificationType.LOW_STOCK, sku, name: label, available };
    }
    return null;
  }

  await tx.stockAlert.updateMany({
    where: { inventoryId, status: AlertStatus.ACTIVE },
    data: { status: AlertStatus.RESOLVED, resolvedAt: new Date() },
  });
  return null;
}

export async function listInventory(query: Record<string, unknown>) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const search = typeof query.search === 'string' ? query.search.trim() : '';

  const where: Prisma.InventoryWhereInput = search
    ? {
        OR: [
          { product: { name: { contains: search, mode: 'insensitive' } } },
          { product: { sku: { contains: search, mode: 'insensitive' } } },
          { variant: { name: { contains: search, mode: 'insensitive' } } },
          { variant: { sku: { contains: search, mode: 'insensitive' } } },
        ],
      }
    : {};

  const [total, items] = await Promise.all([
    prisma.inventory.count({ where }),
    prisma.inventory.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { updatedAt: 'desc' },
      include: {
        warehouse: { select: { id: true, name: true, code: true } },
        product: { select: { id: true, name: true, sku: true, basePrice: true, costPrice: true, status: true } },
        variant: {
          select: {
            id: true,
            name: true,
            sku: true,
            price: true,
            product: { select: { id: true, name: true } },
          },
        },
      },
    }),
  ]);

  const enriched = items.map((inv) => {
    const availableStock = computeAvailable(inv);
    const unitCost = Number(inv.product?.costPrice ?? inv.product?.basePrice ?? inv.variant?.price ?? 0);
    return {
      ...inv,
      availableStock,
      valuation: inv.quantityOnHand * unitCost,
      stockHealth:
        availableStock <= 0
          ? 'OUT_OF_STOCK'
          : availableStock <= inv.reorderLevel
          ? 'LOW_STOCK'
          : 'HEALTHY',
    };
  });

  return { items: enriched, meta: buildPagination(page, limit, total) };
}

export async function getInventoryById(id: string) {
  const inv = await prisma.inventory.findUnique({
    where: { id },
    include: {
      warehouse: true,
      product: true,
      variant: { include: { product: true } },
      alerts: { where: { status: AlertStatus.ACTIVE } },
      transactions: {
        orderBy: { createdAt: 'desc' },
        take: 30,
        include: { user: { select: { id: true, firstName: true, lastName: true } } },
      },
    },
  });
  if (!inv) throw new AppError('Inventory record not found', 404);
  return { ...inv, availableStock: computeAvailable(inv) };
}

export async function listTransactions(query: Record<string, unknown>, inventoryId?: string) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const type = typeof query.type === 'string' && query.type ? (query.type as TransactionType) : undefined;

  const where: Prisma.InventoryTransactionWhereInput = {
    ...(inventoryId ? { inventoryId } : {}),
    ...(type ? { type } : {}),
  };

  const [total, items] = await Promise.all([
    prisma.inventoryTransaction.count({ where }),
    prisma.inventoryTransaction.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
        inventory: {
          include: {
            product: { select: { id: true, name: true, sku: true } },
            variant: { select: { id: true, name: true, sku: true } },
          },
        },
      },
    }),
  ]);

  return { items, meta: buildPagination(page, limit, total) };
}

export async function getLowStockItems() {
  const all = await prisma.inventory.findMany({
    include: {
      warehouse: true,
      product: { select: { id: true, name: true, sku: true, basePrice: true } },
      variant: { select: { id: true, name: true, sku: true, price: true, product: { select: { name: true } } } },
    },
  });
  return all
    .map((inv) => ({ ...inv, availableStock: computeAvailable(inv) }))
    .filter((inv) => inv.availableStock > 0 && inv.availableStock <= inv.reorderLevel);
}

export async function getOutOfStockItems() {
  const all = await prisma.inventory.findMany({
    include: {
      warehouse: true,
      product: { select: { id: true, name: true, sku: true, basePrice: true } },
      variant: { select: { id: true, name: true, sku: true, price: true, product: { select: { name: true } } } },
    },
  });
  return all
    .map((inv) => ({ ...inv, availableStock: computeAvailable(inv) }))
    .filter((inv) => inv.availableStock <= 0);
}

export async function stockIn(
  input: { inventoryId: string; quantity: number; reason: string; referenceType?: string; referenceId?: string },
  userId: string
) {
  const { updated, alert } = await prisma.$transaction(async (tx) => {
    const inv = await tx.inventory.findUnique({ where: { id: input.inventoryId } });
    if (!inv) throw new AppError('Inventory record not found', 404);

    const prev = inv.quantityOnHand;
    const next = prev + input.quantity;

    const u = await tx.inventory.update({
      where: { id: inv.id },
      data: { quantityOnHand: { increment: input.quantity } },
    });

    await tx.inventoryTransaction.create({
      data: {
        inventoryId: inv.id,
        type: TransactionType.STOCK_IN,
        quantity: input.quantity,
        previousQuantity: prev,
        newQuantity: next,
        reason: input.reason,
        referenceType: input.referenceType ?? 'STOCK_IN',
        referenceId: input.referenceId,
        performedBy: userId,
      },
    });

    await recordAuditLog({
      userId,
      action: 'INVENTORY_STOCK_IN',
      module: 'inventory',
      entityType: 'Inventory',
      entityId: inv.id,
      oldValues: { quantityOnHand: prev },
      newValues: { quantityOnHand: next, reason: input.reason },
    }, tx);

    const alertInfo = await evaluateStockAlerts(tx, inv.id);
    return { updated: u, alert: alertInfo };
  });

  getIO()?.emit(SOCKET_EVENTS.INVENTORY_UPDATED, { inventoryId: updated.id });
  if (alert?.alertType) {
    await createAndDispatchNotification({
      type: alert.alertType,
      title: alert.alertType === NotificationType.OUT_OF_STOCK ? 'Out of Stock Alert' : 'Low Stock Alert',
      message: `${alert.name} (${alert.sku}) has ${alert.available} available units.`,
      entityType: 'Inventory',
      entityId: updated.id,
    });
  }

  return { ...updated, availableStock: computeAvailable(updated) };
}

export async function adjustStock(
  input: {
    inventoryId: string;
    adjustmentType: AdjustmentType;
    quantity: number;
    reason: string;
    reorderLevel?: number;
  },
  userId: string
) {
  const { updated, alert } = await prisma.$transaction(async (tx) => {
    const inv = await tx.inventory.findUnique({ where: { id: input.inventoryId } });
    if (!inv) throw new AppError('Inventory record not found', 404);

    const prev = inv.quantityOnHand;
    let next = prev;
    let delta = 0;

    if (input.adjustmentType === AdjustmentType.ADD) {
      if (input.quantity <= 0) throw new AppError('Quantity must be positive for ADD', 400);
      next = prev + input.quantity;
      delta = input.quantity;
    } else if (input.adjustmentType === AdjustmentType.REMOVE) {
      if (input.quantity <= 0) throw new AppError('Quantity must be positive for REMOVE', 400);
      if (prev - inv.quantityReserved < input.quantity) {
        throw new AppError('Cannot remove more than available unreserved stock', 409);
      }
      next = prev - input.quantity;
      delta = input.quantity;
    } else {
      // CORRECT: set exact quantityOnHand
      if (input.quantity < inv.quantityReserved) {
        throw new AppError('Corrected stock cannot be less than reserved quantity', 409);
      }
      next = input.quantity;
      delta = Math.abs(next - prev);
    }

    const u = await tx.inventory.update({
      where: { id: inv.id },
      data: {
        quantityOnHand: next,
        ...(input.reorderLevel !== undefined ? { reorderLevel: input.reorderLevel } : {}),
      },
    });

    await tx.stockAdjustment.create({
      data: {
        inventoryId: inv.id,
        adjustmentType: input.adjustmentType,
        quantity: input.quantity,
        reason: input.reason,
        performedBy: userId,
      },
    });

    await tx.inventoryTransaction.create({
      data: {
        inventoryId: inv.id,
        type: TransactionType.ADJUSTMENT,
        quantity: delta || 0,
        previousQuantity: prev,
        newQuantity: next,
        reason: input.reason,
        referenceType: 'ADJUSTMENT',
        performedBy: userId,
      },
    });

    await recordAuditLog({
      userId,
      action: 'INVENTORY_ADJUSTED',
      module: 'inventory',
      entityType: 'Inventory',
      entityId: inv.id,
      oldValues: { quantityOnHand: prev },
      newValues: { quantityOnHand: next, adjustmentType: input.adjustmentType, reason: input.reason },
    }, tx);

    const alertInfo = await evaluateStockAlerts(tx, inv.id);
    return { updated: u, alert: alertInfo };
  });

  getIO()?.emit(SOCKET_EVENTS.INVENTORY_UPDATED, { inventoryId: updated.id });
  if (alert?.alertType) {
    await createAndDispatchNotification({
      type: alert.alertType,
      title: alert.alertType === NotificationType.OUT_OF_STOCK ? 'Out of Stock Alert' : 'Low Stock Alert',
      message: `${alert.name} (${alert.sku}) has ${alert.available} available units.`,
      entityType: 'Inventory',
      entityId: updated.id,
    });
  }

  return { ...updated, availableStock: computeAvailable(updated) };
}

// =========================================================================
// TRANSACTIONAL HELPERS CALLED BY OrderProcessingService (SINGLE SOURCE OF TRUTH)
// =========================================================================

export async function reserveStockInTx(
  tx: Prisma.TransactionClient,
  params: {
    productId?: string | null;
    variantId?: string | null;
    quantity: number;
    orderId: string;
    orderNumber: string;
    userId: string;
  }
) {
  const inv = await tx.inventory.findFirst({
    where: params.variantId ? { variantId: params.variantId } : { productId: params.productId! },
    orderBy: { updatedAt: 'asc' },
  });

  if (!inv) {
    throw new AppError('Inventory record not found for requested item', 404);
  }

  // Atomic conditional update to prevent overselling under concurrent requests
  const affected = await tx.$executeRaw`
    UPDATE inventories
    SET quantity_reserved = quantity_reserved + ${params.quantity},
        updated_at = NOW()
    WHERE id = ${inv.id}::uuid
      AND (quantity_on_hand - quantity_reserved) >= ${params.quantity}
  `;

  if (affected === 0) {
    throw new AppError('Insufficient available stock to fulfill order', 409);
  }

  const prevAvailable = inv.quantityOnHand - inv.quantityReserved;
  const newAvailable = prevAvailable - params.quantity;

  await tx.inventoryTransaction.create({
    data: {
      inventoryId: inv.id,
      type: TransactionType.RESERVATION,
      quantity: params.quantity,
      previousQuantity: prevAvailable,
      newQuantity: newAvailable,
      reason: `Reserved for order ${params.orderNumber}`,
      referenceType: 'ORDER',
      referenceId: params.orderId,
      performedBy: params.userId,
    },
  });

  return evaluateStockAlerts(tx, inv.id);
}

export async function releaseReservationInTx(
  tx: Prisma.TransactionClient,
  params: {
    productId?: string | null;
    variantId?: string | null;
    quantity: number;
    orderId: string;
    orderNumber: string;
    userId: string;
  }
) {
  const inv = await tx.inventory.findFirst({
    where: params.variantId ? { variantId: params.variantId } : { productId: params.productId! },
  });
  if (!inv) return null;

  const affected = await tx.$executeRaw`
    UPDATE inventories
    SET quantity_reserved = quantity_reserved - ${params.quantity},
        updated_at = NOW()
    WHERE id = ${inv.id}::uuid
      AND quantity_reserved >= ${params.quantity}
  `;

  if (affected === 0) {
    throw new AppError('Reserved stock underflow while releasing order reservation', 409);
  }

  const prevAvailable = inv.quantityOnHand - inv.quantityReserved;
  const newAvailable = prevAvailable + params.quantity;

  await tx.inventoryTransaction.create({
    data: {
      inventoryId: inv.id,
      type: TransactionType.RELEASE,
      quantity: params.quantity,
      previousQuantity: prevAvailable,
      newQuantity: newAvailable,
      reason: `Reservation released for cancelled order ${params.orderNumber}`,
      referenceType: 'ORDER',
      referenceId: params.orderId,
      performedBy: params.userId,
    },
  });

  return evaluateStockAlerts(tx, inv.id);
}

export async function deductReservedStockInTx(
  tx: Prisma.TransactionClient,
  params: {
    productId?: string | null;
    variantId?: string | null;
    quantity: number;
    orderId: string;
    orderNumber: string;
    userId: string;
  }
) {
  const inv = await tx.inventory.findFirst({
    where: params.variantId ? { variantId: params.variantId } : { productId: params.productId! },
  });
  if (!inv) return null;

  const affected = await tx.$executeRaw`
    UPDATE inventories
    SET quantity_on_hand = quantity_on_hand - ${params.quantity},
        quantity_reserved = quantity_reserved - ${params.quantity},
        updated_at = NOW()
    WHERE id = ${inv.id}::uuid
      AND quantity_on_hand >= ${params.quantity}
      AND quantity_reserved >= ${params.quantity}
  `;

  if (affected === 0) {
    throw new AppError('Insufficient reserved or on-hand stock for fulfillment', 409);
  }

  await tx.inventoryTransaction.create({
    data: {
      inventoryId: inv.id,
      type: TransactionType.SALE,
      quantity: params.quantity,
      previousQuantity: inv.quantityOnHand,
      newQuantity: inv.quantityOnHand - params.quantity,
      reason: `Fulfilled order ${params.orderNumber}`,
      referenceType: 'ORDER',
      referenceId: params.orderId,
      performedBy: params.userId,
    },
  });

  return evaluateStockAlerts(tx, inv.id);
}

export async function transferStock(
  input: { sourceInventoryId: string; destinationWarehouseId: string; quantity: number; reason: string },
  userId: string
) {
  const result = await prisma.$transaction(async (tx) => {
    const source = await tx.inventory.findUnique({ where: { id: input.sourceInventoryId } });
    if (!source) throw new AppError('Source inventory record not found', 404);
    if (source.warehouseId === input.destinationWarehouseId) {
      throw new AppError('Source and destination warehouses must be different', 400);
    }

    const destWarehouse = await tx.warehouse.findFirst({
      where: { id: input.destinationWarehouseId, isActive: true },
    });
    if (!destWarehouse) throw new AppError('Active destination warehouse not found', 404);

    // Atomic conditional deduction from source available stock
    const affected = await tx.$executeRaw`
      UPDATE inventories
      SET quantity_on_hand = quantity_on_hand - ${input.quantity},
          updated_at = NOW()
      WHERE id = ${source.id}::uuid
        AND (quantity_on_hand - quantity_reserved) >= ${input.quantity}
    `;
    if (affected === 0) {
      throw new AppError('Insufficient available stock in source warehouse for transfer', 409);
    }

    let dest = await tx.inventory.findFirst({
      where: source.variantId
        ? { variantId: source.variantId, warehouseId: destWarehouse.id }
        : { productId: source.productId!, warehouseId: destWarehouse.id },
    });

    const destPrev = dest ? dest.quantityOnHand : 0;
    if (!dest) {
      dest = await tx.inventory.create({
        data: {
          productId: source.productId,
          variantId: source.variantId,
          warehouseId: destWarehouse.id,
          quantityOnHand: input.quantity,
          quantityReserved: 0,
          reorderLevel: source.reorderLevel,
        },
      });
    } else {
      dest = await tx.inventory.update({
        where: { id: dest.id },
        data: { quantityOnHand: { increment: input.quantity } },
      });
    }

    await tx.inventoryTransaction.createMany({
      data: [
        {
          inventoryId: source.id,
          type: TransactionType.TRANSFER_OUT,
          quantity: input.quantity,
          previousQuantity: source.quantityOnHand,
          newQuantity: source.quantityOnHand - input.quantity,
          reason: input.reason,
          referenceType: 'TRANSFER',
          referenceId: dest.id,
          performedBy: userId,
        },
        {
          inventoryId: dest.id,
          type: TransactionType.TRANSFER_IN,
          quantity: input.quantity,
          previousQuantity: destPrev,
          newQuantity: destPrev + input.quantity,
          reason: input.reason,
          referenceType: 'TRANSFER',
          referenceId: source.id,
          performedBy: userId,
        },
      ],
    });

    await recordAuditLog({
      userId,
      action: 'INVENTORY_TRANSFERRED',
      module: 'inventory',
      entityType: 'Inventory',
      entityId: source.id,
      newValues: {
        sourceInventoryId: source.id,
        destinationInventoryId: dest.id,
        quantity: input.quantity,
        reason: input.reason,
      },
    }, tx);

    await evaluateStockAlerts(tx, source.id);
    await evaluateStockAlerts(tx, dest.id);

    return { sourceInventoryId: source.id, destinationInventoryId: dest.id, quantity: input.quantity };
  });

  getIO()?.emit(SOCKET_EVENTS.INVENTORY_UPDATED, result);
  return result;
}
