import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { prisma } from '../../database/prisma';
import { AppError } from '../../utils/app-error';
import { buildPagination, sendSuccess } from '../../utils/api-response';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const unreadOnly = req.query.unreadOnly === 'true';

    const where = {
      userId: req.user!.id,
      ...(unreadOnly ? { isRead: false } : {}),
    };

    const [total, items] = await Promise.all([
      prisma.notificationRecipient.count({ where }),
      prisma.notificationRecipient.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { notification: true },
      }),
    ]);

    return sendSuccess(res, items, 'Notifications retrieved', 200, buildPagination(page, limit, total));
  } catch (err) {
    next(err);
  }
});

router.get('/unread-count', async (req, res, next) => {
  try {
    const count = await prisma.notificationRecipient.count({
      where: { userId: req.user!.id, isRead: false },
    });
    return sendSuccess(res, { count }, 'Unread count retrieved');
  } catch (err) {
    next(err);
  }
});

router.patch('/read-all', async (req, res, next) => {
  try {
    await prisma.notificationRecipient.updateMany({
      where: { userId: req.user!.id, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
    return sendSuccess(res, null, 'All notifications marked as read');
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/read', async (req, res, next) => {
  try {
    const rec = await prisma.notificationRecipient.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!rec) throw new AppError('Notification not found', 404);

    const updated = await prisma.notificationRecipient.update({
      where: { id: rec.id },
      data: { isRead: true, readAt: new Date() },
    });
    return sendSuccess(res, updated, 'Notification marked as read');
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const rec = await prisma.notificationRecipient.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!rec) throw new AppError('Notification not found', 404);
    await prisma.notificationRecipient.delete({ where: { id: rec.id } });
    return sendSuccess(res, null, 'Notification removed');
  } catch (err) {
    next(err);
  }
});

export default router;
