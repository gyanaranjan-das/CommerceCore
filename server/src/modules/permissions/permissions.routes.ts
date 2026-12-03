import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { PERMISSIONS } from '../../constants/permissions';
import { prisma } from '../../database/prisma';
import { sendSuccess } from '../../utils/api-response';

const router = Router();
router.use(authenticate);

router.get('/', authorize(PERMISSIONS.ROLES_READ), async (_req, res, next) => {
  try {
    const permissions = await prisma.permission.findMany({
      orderBy: [{ module: 'asc' }, { slug: 'asc' }],
    });
    return sendSuccess(res, permissions, 'Permissions retrieved successfully');
  } catch (err) {
    next(err);
  }
});

export default router;
