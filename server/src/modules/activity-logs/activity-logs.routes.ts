import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { PERMISSIONS } from '../../constants/permissions';
import { prisma } from '../../database/prisma';
import { AppError } from '../../utils/app-error';
import { buildPagination, sendSuccess } from '../../utils/api-response';

const router = Router();
router.use(authenticate, authorize(PERMISSIONS.ACTIVITY_LOGS_READ));

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const moduleFilter = typeof req.query.module === 'string' && req.query.module ? req.query.module : undefined;
    const actionFilter = typeof req.query.action === 'string' && req.query.action ? req.query.action : undefined;
    const userId = typeof req.query.userId === 'string' && req.query.userId ? req.query.userId : undefined;

    const where = {
      ...(moduleFilter ? { module: moduleFilter } : {}),
      ...(actionFilter ? { action: { contains: actionFilter, mode: 'insensitive' as const } } : {}),
      ...(userId ? { userId } : {}),
    };

    const [total, items] = await Promise.all([
      prisma.activityLog.count({ where }),
      prisma.activityLog.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
      }),
    ]);

    return sendSuccess(res, items, 'Activity logs retrieved', 200, buildPagination(page, limit, total));
  } catch (err) {
    next(err);
  }
});

router.get('/entity/:entityType/:entityId', async (req, res, next) => {
  try {
    const logs = await prisma.activityLog.findMany({
      where: {
        entityType: String(req.params.entityType),
        entityId: String(req.params.entityId),
      },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
    });
    return sendSuccess(res, logs, 'Entity activity logs retrieved');
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const log = await prisma.activityLog.findUnique({
      where: { id: String(req.params.id) },
      include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
    });
    if (!log) throw new AppError('Activity log not found', 404);
    return sendSuccess(res, log, 'Activity log retrieved');
  } catch (err) {
    next(err);
  }
});

export default router;
