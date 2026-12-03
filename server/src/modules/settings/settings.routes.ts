import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validate } from '../../middleware/validate';
import { PERMISSIONS } from '../../constants/permissions';
import { prisma } from '../../database/prisma';
import { AppError } from '../../utils/app-error';
import { sendSuccess } from '../../utils/api-response';
import { recordAuditLog } from '../activity-logs/audit.service';

const router = Router();
router.use(authenticate);

const updateSettingsSchema = z.object({
  settings: z.array(
    z.object({
      key: z.string().min(1).max(150),
      value: z.any(),
      description: z.string().optional(),
    })
  ).min(1),
});

router.get('/', authorize(PERMISSIONS.SETTINGS_READ), async (_req, res, next) => {
  try {
    const settings = await prisma.systemSetting.findMany({ orderBy: { key: 'asc' } });
    return sendSuccess(res, settings, 'Settings retrieved');
  } catch (err) {
    next(err);
  }
});

router.get('/:key', authorize(PERMISSIONS.SETTINGS_READ), async (req, res, next) => {
  try {
    const setting = await prisma.systemSetting.findUnique({ where: { key: String(req.params.key) } });
    if (!setting) throw new AppError('Setting not found', 404);
    return sendSuccess(res, setting, 'Setting retrieved');
  } catch (err) {
    next(err);
  }
});

router.patch('/', authorize(PERMISSIONS.SETTINGS_UPDATE), validate({ body: updateSettingsSchema }), async (req, res, next) => {
  try {
    const updated = await prisma.$transaction(async (tx) => {
      const results = [];
      for (const s of req.body.settings) {
        const resItem = await tx.systemSetting.upsert({
          where: { key: s.key },
          update: { value: s.value, description: s.description, updatedBy: req.user!.id },
          create: { key: s.key, value: s.value, description: s.description, updatedBy: req.user!.id },
        });
        results.push(resItem);
      }
      await recordAuditLog({
        userId: req.user!.id,
        action: 'SETTINGS_UPDATED',
        module: 'settings',
        entityType: 'SystemSetting',
        newValues: { keys: req.body.settings.map((s: any) => s.key) },
      }, tx);
      return results;
    });

    return sendSuccess(res, updated, 'Settings updated successfully');
  } catch (err) {
    next(err);
  }
});

export default router;
