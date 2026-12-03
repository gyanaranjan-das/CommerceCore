import { Router } from 'express';
import { OrderStatus } from '@prisma/client';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { PERMISSIONS } from '../../constants/permissions';
import { prisma } from '../../database/prisma';
import { sendSuccess } from '../../utils/api-response';

const router = Router();
router.use(authenticate, authorize(PERMISSIONS.DASHBOARD_READ));

function getDateRange(daysQuery?: unknown) {
  const days = Math.min(365, Math.max(1, Number(daysQuery) || 30));
  const start = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return { start, days };
}

router.get('/overview', async (req, res, next) => {
  try {
    const { start } = getDateRange(req.query.days);

    const [orders, totalProducts, totalCustomers, pendingOrders, inventories] = await Promise.all([
      prisma.order.findMany({
        where: { createdAt: { gte: start } },
        select: { totalAmount: true, status: true },
      }),
      prisma.product.count({ where: { deletedAt: null } }),
      prisma.customer.count({ where: { deletedAt: null } }),
      prisma.order.count({ where: { status: { in: [OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.PROCESSING] } } }),
      prisma.inventory.findMany({
        include: {
          product: { select: { costPrice: true, basePrice: true } },
          variant: { select: { price: true } },
        },
      }),
    ]);

    const nonCancelled = orders.filter((o) => o.status !== OrderStatus.CANCELLED && o.status !== OrderStatus.RETURNED);
    const totalRevenue = nonCancelled.reduce((sum, o) => sum + Number(o.totalAmount), 0);
    const averageOrderValue = nonCancelled.length > 0 ? totalRevenue / nonCancelled.length : 0;

    let lowStockCount = 0;
    let outOfStockCount = 0;
    let totalUnits = 0;
    let inventoryValuation = 0;

    for (const inv of inventories) {
      const available = inv.quantityOnHand - inv.quantityReserved;
      totalUnits += inv.quantityOnHand;
      const unitCost = Number(inv.product?.costPrice ?? inv.product?.basePrice ?? inv.variant?.price ?? 0);
      inventoryValuation += inv.quantityOnHand * unitCost;
      if (available <= 0) outOfStockCount++;
      else if (available <= inv.reorderLevel) lowStockCount++;
    }

    return sendSuccess(res, {
      totalRevenue,
      totalOrders: orders.length,
      totalProducts,
      totalCustomers,
      pendingOrders,
      averageOrderValue,
      lowStockCount,
      outOfStockCount,
      totalUnits,
      inventoryValuation,
    }, 'Dashboard overview retrieved');
  } catch (err) {
    next(err);
  }
});

router.get('/sales', async (req, res, next) => {
  try {
    const { start } = getDateRange(req.query.days);
    const orders = await prisma.order.findMany({
      where: {
        createdAt: { gte: start },
        status: { notIn: [OrderStatus.CANCELLED, OrderStatus.RETURNED] },
      },
      orderBy: { createdAt: 'asc' },
      select: { totalAmount: true, createdAt: true },
    });

    const dailyMap = new Map<string, { date: string; revenue: number; orders: number }>();
    for (const o of orders) {
      const date = o.createdAt.toISOString().slice(0, 10);
      const curr = dailyMap.get(date) ?? { date, revenue: 0, orders: 0 };
      curr.revenue += Number(o.totalAmount);
      curr.orders += 1;
      dailyMap.set(date, curr);
    }

    return sendSuccess(res, Array.from(dailyMap.values()), 'Sales analytics retrieved');
  } catch (err) {
    next(err);
  }
});

router.get('/orders', async (_req, res, next) => {
  try {
    const grouped = await prisma.order.groupBy({
      by: ['status'],
      _count: { _all: true },
    });
    const recentOrders = await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 8,
      include: { customer: { select: { firstName: true, lastName: true } } },
    });
    return sendSuccess(res, {
      distribution: grouped.map((g) => ({ status: g.status, count: g._count._all })),
      recentOrders,
    }, 'Order analytics retrieved');
  } catch (err) {
    next(err);
  }
});

router.get('/inventory', async (_req, res, next) => {
  try {
    const inventories = await prisma.inventory.findMany({
      include: {
        product: { select: { name: true, sku: true, costPrice: true, basePrice: true } },
        variant: { select: { name: true, sku: true, price: true } },
      },
    });
    const lowStock = inventories
      .map((i) => ({ ...i, availableStock: i.quantityOnHand - i.quantityReserved }))
      .filter((i) => i.availableStock <= i.reorderLevel)
      .slice(0, 10);

    return sendSuccess(res, { lowStock }, 'Inventory analytics retrieved');
  } catch (err) {
    next(err);
  }
});

router.get('/top-products', async (_req, res, next) => {
  try {
    const grouped = await prisma.orderItem.groupBy({
      by: ['productName', 'sku'],
      _sum: { quantity: true, lineTotal: true },
      orderBy: { _sum: { lineTotal: 'desc' } },
      take: 8,
    });
    return sendSuccess(res, grouped, 'Top products retrieved');
  } catch (err) {
    next(err);
  }
});

router.get('/recent-activity', async (_req, res, next) => {
  try {
    const logs = await prisma.activityLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 12,
      include: { user: { select: { firstName: true, lastName: true, email: true } } },
    });
    return sendSuccess(res, logs, 'Recent activity retrieved');
  } catch (err) {
    next(err);
  }
});

export default router;
