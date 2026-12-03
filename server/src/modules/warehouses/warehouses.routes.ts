import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validate } from '../../middleware/validate';
import { PERMISSIONS } from '../../constants/permissions';
import { prisma } from '../../database/prisma';
import { sendSuccess } from '../../utils/api-response';

const router = Router();
router.use(authenticate);

const createWarehouseSchema = z.object({
  name: z.string().trim().min(1).max(150),
  code: z.string().trim().min(2).max(50).toUpperCase(),
  address: z.string().optional(),
  isActive: z.boolean().default(true),
});

router.get('/', authorize(PERMISSIONS.INVENTORY_READ), async (_req, res, next) => {
  try {
    const warehouses = await prisma.warehouse.findMany({
      orderBy: { createdAt: 'asc' },
      include: { _count: { select: { inventories: true } } },
    });
    return sendSuccess(res, warehouses, 'Warehouses retrieved');
  } catch (err) {
    next(err);
  }
});

router.post('/', authorize(PERMISSIONS.INVENTORY_ADJUST), validate({ body: createWarehouseSchema }), async (req, res, next) => {
  try {
    const warehouse = await prisma.warehouse.create({ data: req.body });
    return sendSuccess(res, warehouse, 'Warehouse created', 201);
  } catch (err) {
    next(err);
  }
});

export default router;
