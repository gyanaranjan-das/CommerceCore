import { Router } from 'express';
import { AddressType, CustomerStatus, OrderStatus } from '@prisma/client';
import { z } from 'zod';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validate } from '../../middleware/validate';
import { PERMISSIONS } from '../../constants/permissions';
import { prisma } from '../../database/prisma';
import { AppError } from '../../utils/app-error';
import { buildPagination, sendSuccess } from '../../utils/api-response';
import { recordAuditLog } from '../activity-logs/audit.service';

const router = Router();
router.use(authenticate);

const addressSchema = z.object({
  addressLine1: z.string().trim().min(1).max(255),
  addressLine2: z.string().max(255).optional(),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().min(1).max(100),
  postalCode: z.string().trim().min(1).max(20),
  country: z.string().trim().min(1).max(100),
  addressType: z.nativeEnum(AddressType).default(AddressType.SHIPPING),
  isDefault: z.boolean().default(false),
});

const createCustomerSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z.string().trim().email().nullable().optional(),
  phone: z.string().trim().max(20).nullable().optional(),
  status: z.nativeEnum(CustomerStatus).default(CustomerStatus.ACTIVE),
  notes: z.string().optional(),
  address: addressSchema.optional(),
});

const updateCustomerSchema = createCustomerSchema.partial().omit({ address: true });

router.get('/', authorize(PERMISSIONS.CUSTOMERS_READ), async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query.status === 'string' && req.query.status ? (req.query.status as CustomerStatus) : undefined;

    const where = {
      deletedAt: null,
      ...(status ? { status } : {}),
      ...(search
        ? {
            OR: [
              { firstName: { contains: search, mode: 'insensitive' as const } },
              { lastName: { contains: search, mode: 'insensitive' as const } },
              { email: { contains: search, mode: 'insensitive' as const } },
              { phone: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [total, customers] = await Promise.all([
      prisma.customer.count({ where }),
      prisma.customer.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          addresses: true,
          orders: {
            select: { id: true, totalAmount: true, status: true, createdAt: true },
          },
        },
      }),
    ]);

    const enriched = customers.map((c) => {
      const validOrders = c.orders.filter((o) => o.status !== OrderStatus.CANCELLED);
      const totalSpent = validOrders.reduce((acc, o) => acc + Number(o.totalAmount), 0);
      return {
        ...c,
        totalOrders: c.orders.length,
        totalSpent,
        lastOrderAt: c.orders[0]?.createdAt ?? null,
      };
    });

    return sendSuccess(res, enriched, 'Customers retrieved successfully', 200, buildPagination(page, limit, total));
  } catch (err) {
    next(err);
  }
});

router.post('/', authorize(PERMISSIONS.CUSTOMERS_CREATE), validate({ body: createCustomerSchema }), async (req, res, next) => {
  try {
    const { address, ...data } = req.body;
    const customer = await prisma.customer.create({
      data: {
        ...data,
        ...(address ? { addresses: { create: address } } : {}),
      },
      include: { addresses: true },
    });

    await recordAuditLog({
      userId: req.user!.id,
      action: 'CUSTOMER_CREATED',
      module: 'customers',
      entityType: 'Customer',
      entityId: customer.id,
      newValues: { firstName: customer.firstName, lastName: customer.lastName, email: customer.email },
    });

    return sendSuccess(res, customer, 'Customer created successfully', 201);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authorize(PERMISSIONS.CUSTOMERS_READ), async (req, res, next) => {
  try {
    const customer = await prisma.customer.findFirst({
      where: { id: String(req.params.id), deletedAt: null },
      include: {
        addresses: true,
        orders: { orderBy: { createdAt: 'desc' }, take: 20 },
      },
    });
    if (!customer) throw new AppError('Customer not found', 404);
    return sendSuccess(res, customer, 'Customer retrieved successfully');
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', authorize(PERMISSIONS.CUSTOMERS_UPDATE), validate({ body: updateCustomerSchema }), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.customer.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError('Customer not found', 404);

    const updated = await prisma.customer.update({
      where: { id },
      data: req.body,
      include: { addresses: true },
    });

    return sendSuccess(res, updated, 'Customer updated successfully');
  } catch (err) {
    next(err);
  }
});

router.get('/:id/orders', authorize(PERMISSIONS.CUSTOMERS_READ), async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      where: { customerId: String(req.params.id) },
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    });
    return sendSuccess(res, orders, 'Customer orders retrieved');
  } catch (err) {
    next(err);
  }
});

router.post('/:id/addresses', authorize(PERMISSIONS.CUSTOMERS_UPDATE), validate({ body: addressSchema }), async (req, res, next) => {
  try {
    const customerId = String(req.params.id);
    const customer = await prisma.customer.findFirst({ where: { id: customerId, deletedAt: null } });
    if (!customer) throw new AppError('Customer not found', 404);

    const addr = await prisma.customerAddress.create({
      data: { customerId, ...req.body },
    });
    return sendSuccess(res, addr, 'Address added', 201);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/addresses/:addressId', authorize(PERMISSIONS.CUSTOMERS_UPDATE), validate({ body: addressSchema.partial() }), async (req, res, next) => {
  try {
    const addr = await prisma.customerAddress.findFirst({
      where: { id: String(req.params.addressId), customerId: String(req.params.id) },
    });
    if (!addr) throw new AppError('Address not found', 404);

    const updated = await prisma.customerAddress.update({
      where: { id: addr.id },
      data: req.body,
    });
    return sendSuccess(res, updated, 'Address updated');
  } catch (err) {
    next(err);
  }
});

router.delete('/:id/addresses/:addressId', authorize(PERMISSIONS.CUSTOMERS_UPDATE), async (req, res, next) => {
  try {
    const addr = await prisma.customerAddress.findFirst({
      where: { id: String(req.params.addressId), customerId: String(req.params.id) },
    });
    if (!addr) throw new AppError('Address not found', 404);
    await prisma.customerAddress.delete({ where: { id: addr.id } });
    return sendSuccess(res, null, 'Address removed');
  } catch (err) {
    next(err);
  }
});

export default router;
