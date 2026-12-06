import { NotificationType, OrderStatus, Prisma, ProductStatus } from '@prisma/client';
import { prisma } from '../../database/prisma';
import { AppError } from '../../utils/app-error';
import { buildPagination } from '../../utils/api-response';
import { recordAuditLog } from '../activity-logs/audit.service';
import { createAndDispatchNotification } from '../../services/notification.service';
import { getIO } from '../../sockets/socket.server';
import { SOCKET_EVENTS } from '../../sockets/socket.events';
import {
  deductReservedStockInTx,
  releaseReservationInTx,
  reserveStockInTx,
} from '../inventory/inventory.service';

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  DRAFT: [OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
  PENDING: [OrderStatus.CONFIRMED, OrderStatus.PROCESSING, OrderStatus.CANCELLED],
  CONFIRMED: [OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  PROCESSING: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  SHIPPED: [OrderStatus.DELIVERED],
  DELIVERED: [OrderStatus.RETURNED],
  CANCELLED: [],
  RETURNED: [],
};

function generateOrderNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `ORD-${datePart}-${rand}`;
}

export async function listOrders(query: Record<string, unknown>) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const search = typeof query.search === 'string' ? query.search.trim() : '';
  const status = typeof query.status === 'string' && query.status ? (query.status as OrderStatus) : undefined;

  const where: Prisma.OrderWhereInput = {
    ...(status ? { status } : {}),
    ...(search
      ? {
          OR: [
            { orderNumber: { contains: search, mode: 'insensitive' } },
            { customer: { firstName: { contains: search, mode: 'insensitive' } } },
            { customer: { lastName: { contains: search, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };

  const [total, items] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { id: true, firstName: true, lastName: true, email: true } },
        _count: { select: { items: true } },
      },
    }),
  ]);

  return { items, meta: buildPagination(page, limit, total) };
}

export async function getOrderById(id: string) {
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      customer: true,
      creator: { select: { id: true, firstName: true, lastName: true, email: true } },
      items: true,
      addresses: true,
      statusHistory: {
        orderBy: { createdAt: 'asc' },
        include: { user: { select: { id: true, firstName: true, lastName: true } } },
      },
      cancellation: {
        include: { user: { select: { id: true, firstName: true, lastName: true } } },
      },
    },
  });
  if (!order) throw new AppError('Order not found', 404);
  return order;
}

export async function createOrder(input: any, userId: string) {
  // Consistent lock ordering by productId/variantId to prevent deadlocks
  const sortedItems = [...input.items].sort((a, b) =>
    `${a.productId}:${a.variantId ?? ''}`.localeCompare(`${b.productId}:${b.variantId ?? ''}`)
  );

  const { order, alerts } = await prisma.$transaction(async (tx) => {
    const customer = await tx.customer.findFirst({
      where: { id: input.customerId, deletedAt: null },
      include: { addresses: true },
    });
    if (!customer) throw new AppError('Customer not found', 404);

    let subtotal = 0;
    const preparedItems: Array<{
      productId: string;
      variantId: string | null;
      productName: string;
      sku: string;
      quantity: number;
      unitPrice: number;
      discountAmount: number;
      lineTotal: number;
    }> = [];

    for (const reqItem of sortedItems) {
      const product = await tx.product.findFirst({
        where: { id: reqItem.productId, deletedAt: null },
      });
      if (!product || product.status === ProductStatus.ARCHIVED) {
        throw new AppError('Product is unavailable or archived', 400);
      }

      let unitPrice = Number(product.basePrice);
      let sku = product.sku;
      let productName = product.name;
      let variantId: string | null = null;

      if (reqItem.variantId) {
        const variant = await tx.productVariant.findFirst({
          where: { id: reqItem.variantId, productId: product.id, isActive: true },
        });
        if (!variant) throw new AppError('Active product variant not found', 404);
        unitPrice = Number(variant.price);
        sku = variant.sku;
        productName = `${product.name} - ${variant.name}`;
        variantId = variant.id;
      }

      const lineDiscount = Number(reqItem.discountAmount ?? 0);
      const lineTotal = Math.max(0, unitPrice * reqItem.quantity - lineDiscount);
      subtotal += lineTotal;

      preparedItems.push({
        productId: product.id,
        variantId,
        productName,
        sku,
        quantity: reqItem.quantity,
        unitPrice,
        discountAmount: lineDiscount,
        lineTotal,
      });
    }

    const discountAmount = Number(input.discountAmount ?? 0);
    const taxAmount = Number(input.taxAmount ?? 0);
    const shippingAmount = Number(input.shippingAmount ?? 0);
    const totalAmount = Math.max(0, subtotal - discountAmount + taxAmount + shippingAmount);
    const orderNumber = generateOrderNumber();

    const defaultAddr = customer.addresses.find((a) => a.isDefault) || customer.addresses[0];
    const addressesToCreate =
      input.addresses && input.addresses.length > 0
        ? input.addresses
        : defaultAddr
        ? [
            {
              addressType: defaultAddr.addressType,
              recipientName: `${customer.firstName} ${customer.lastName}`,
              phone: customer.phone || 'N/A',
              addressLine1: defaultAddr.addressLine1,
              addressLine2: defaultAddr.addressLine2,
              city: defaultAddr.city,
              state: defaultAddr.state,
              postalCode: defaultAddr.postalCode,
              country: defaultAddr.country,
            },
          ]
        : [];

    const createdOrder = await tx.order.create({
      data: {
        orderNumber,
        customerId: customer.id,
        status: OrderStatus.PENDING,
        subtotal,
        discountAmount,
        taxAmount,
        shippingAmount,
        totalAmount,
        currency: input.currency ?? 'INR',
        paymentStatus: input.paymentStatus,
        notes: input.notes,
        createdBy: userId,
        items: { create: preparedItems },
        ...(addressesToCreate.length > 0 ? { addresses: { create: addressesToCreate } } : {}),
        statusHistory: {
          create: {
            previousStatus: null,
            newStatus: OrderStatus.PENDING,
            changedBy: userId,
            note: 'Order created',
          },
        },
      },
      include: { items: true, addresses: true, customer: true },
    });

    const triggeredAlerts = [];
    for (const item of preparedItems) {
      const alertInfo = await reserveStockInTx(tx, {
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
        orderId: createdOrder.id,
        orderNumber: createdOrder.orderNumber,
        userId,
      });
      if (alertInfo?.alertType) triggeredAlerts.push(alertInfo);
    }

    await recordAuditLog({
      userId,
      action: 'ORDER_CREATED',
      module: 'orders',
      entityType: 'Order',
      entityId: createdOrder.id,
      newValues: { orderNumber: createdOrder.orderNumber, totalAmount, itemCount: preparedItems.length },
    }, tx);

    return { order: createdOrder, alerts: triggeredAlerts };
  }, { maxWait: 10000, timeout: 20000 });

  // Post-commit real-time & notification dispatch
  getIO()?.emit(SOCKET_EVENTS.ORDER_CREATED, { id: order.id, orderNumber: order.orderNumber });
  getIO()?.emit(SOCKET_EVENTS.INVENTORY_UPDATED, { orderId: order.id });

  await createAndDispatchNotification({
    type: NotificationType.NEW_ORDER,
    title: `New Order ${order.orderNumber}`,
    message: `Order ${order.orderNumber} placed for ${order.currency} ${order.totalAmount}.`,
    entityType: 'Order',
    entityId: order.id,
  });

  for (const alert of alerts) {
    if (alert.alertType) {
      await createAndDispatchNotification({
        type: alert.alertType,
        title: alert.alertType === NotificationType.OUT_OF_STOCK ? 'Out of Stock Alert' : 'Low Stock Alert',
        message: `${alert.name} (${alert.sku}) has ${alert.available} available units.`,
        entityType: 'Inventory',
      });
    }
  }

  return order;
}

export async function updateOrderStatus(id: string, input: { status: OrderStatus; paymentStatus?: any; note?: string }, userId: string) {
  const order = await prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!existing) throw new AppError('Order not found', 404);

    if (input.status === OrderStatus.CANCELLED) {
      throw new AppError('Use the dedicated /cancel endpoint to cancel an order', 400);
    }

    const allowed = ALLOWED_TRANSITIONS[existing.status] || [];
    if (!allowed.includes(input.status)) {
      throw new AppError(`Cannot transition order from ${existing.status} to ${input.status}`, 409);
    }

    // Convert reservation to physical SALE deduction when shipping
    if (input.status === OrderStatus.SHIPPED) {
      for (const item of existing.items) {
        await deductReservedStockInTx(tx, {
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          orderId: existing.id,
          orderNumber: existing.orderNumber,
          userId,
        });
      }
    }

    const updated = await tx.order.update({
      where: { id },
      data: {
        status: input.status,
        ...(input.paymentStatus ? { paymentStatus: input.paymentStatus } : {}),
      },
      include: { items: true, statusHistory: true },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: id,
        previousStatus: existing.status,
        newStatus: input.status,
        changedBy: userId,
        note: input.note,
      },
    });

    await recordAuditLog({
      userId,
      action: 'ORDER_STATUS_UPDATED',
      module: 'orders',
      entityType: 'Order',
      entityId: id,
      oldValues: { status: existing.status },
      newValues: { status: input.status },
    }, tx);

    return updated;
  }, { maxWait: 10000, timeout: 20000 });

  getIO()?.emit(SOCKET_EVENTS.ORDER_UPDATED, { id: order.id, status: order.status });
  return order;
}

export async function cancelOrder(id: string, reason: string, userId: string) {
  const cancelled = await prisma.$transaction(async (tx) => {
    // Atomic conditional update guarantees single-execution cancellation
    const affected = await tx.$executeRaw`
      UPDATE orders
      SET status = 'CANCELLED'::"OrderStatus",
          updated_at = NOW()
      WHERE id = ${id}::uuid
        AND status IN ('DRAFT', 'PENDING', 'CONFIRMED', 'PROCESSING')
    `;

    if (affected === 0) {
      const existing = await tx.order.findUnique({ where: { id }, select: { id: true, status: true } });
      if (!existing) throw new AppError('Order not found', 404);
      throw new AppError(`Order in status ${existing.status} cannot be cancelled`, 409);
    }

    const order = await tx.order.findUniqueOrThrow({
      where: { id },
      include: { items: true },
    });

    for (const item of order.items) {
      await releaseReservationInTx(tx, {
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
        orderId: order.id,
        orderNumber: order.orderNumber,
        userId,
      });
    }

    await tx.orderCancellation.create({
      data: { orderId: id, reason, cancelledBy: userId },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: id,
        newStatus: OrderStatus.CANCELLED,
        changedBy: userId,
        note: reason,
      },
    });

    await recordAuditLog({
      userId,
      action: 'ORDER_CANCELLED',
      module: 'orders',
      entityType: 'Order',
      entityId: id,
      newValues: { status: OrderStatus.CANCELLED, reason },
    }, tx);

    return order;
  }, { maxWait: 10000, timeout: 20000 });

  getIO()?.emit(SOCKET_EVENTS.ORDER_UPDATED, { id: cancelled.id, status: OrderStatus.CANCELLED });
  getIO()?.emit(SOCKET_EVENTS.INVENTORY_UPDATED, { orderId: cancelled.id });

  await createAndDispatchNotification({
    type: NotificationType.ORDER_CANCELLED,
    title: `Order ${cancelled.orderNumber} Cancelled`,
    message: `Order ${cancelled.orderNumber} was cancelled and reserved stock has been released.`,
    entityType: 'Order',
    entityId: cancelled.id,
  });

  return cancelled;
}
