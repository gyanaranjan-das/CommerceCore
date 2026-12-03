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

const createRoleSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(100).regex(/^[a-z0-9-]+$/),
  description: z.string().optional(),
  permissionIds: z.array(z.string().uuid()).optional(),
});

const updateRoleSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().optional(),
});

const updatePermissionsSchema = z.object({
  permissionIds: z.array(z.string().uuid()),
});

router.get('/', authorize(PERMISSIONS.ROLES_READ), async (_req, res, next) => {
  try {
    const roles = await prisma.role.findMany({
      orderBy: { createdAt: 'asc' },
      include: {
        _count: { select: { userRoles: true, rolePermissions: true } },
        rolePermissions: { include: { permission: true } },
      },
    });
    return sendSuccess(res, roles, 'Roles retrieved successfully');
  } catch (err) {
    next(err);
  }
});

router.post('/', authorize(PERMISSIONS.ROLES_MANAGE), validate({ body: createRoleSchema }), async (req, res, next) => {
  try {
    const { name, slug, description, permissionIds = [] } = req.body;
    const role = await prisma.$transaction(async (tx) => {
      const created = await tx.role.create({
        data: { name, slug, description, isSystem: false },
      });
      if (permissionIds.length > 0) {
        await tx.rolePermission.createMany({
          data: permissionIds.map((permissionId: string) => ({ roleId: created.id, permissionId })),
        });
      }
      await recordAuditLog({
        userId: req.user!.id,
        action: 'ROLE_CREATED',
        module: 'roles',
        entityType: 'Role',
        entityId: created.id,
        newValues: { name, slug, permissionIds },
      }, tx);
      return created;
    });
    return sendSuccess(res, role, 'Role created successfully', 201);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authorize(PERMISSIONS.ROLES_READ), async (req, res, next) => {
  try {
    const role = await prisma.role.findUnique({
      where: { id: String(req.params.id) },
      include: { rolePermissions: { include: { permission: true } } },
    });
    if (!role) throw new AppError('Role not found', 404);
    return sendSuccess(res, role, 'Role retrieved successfully');
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', authorize(PERMISSIONS.ROLES_MANAGE), validate({ body: updateRoleSchema }), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const updated = await prisma.role.update({
      where: { id },
      data: req.body,
    });
    return sendSuccess(res, updated, 'Role updated successfully');
  } catch (err) {
    next(err);
  }
});

router.put('/:id/permissions', authorize(PERMISSIONS.ROLES_MANAGE), validate({ body: updatePermissionsSchema }), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const role = await prisma.role.findUnique({ where: { id } });
    if (!role) throw new AppError('Role not found', 404);

    await prisma.$transaction(async (tx) => {
      await tx.rolePermission.deleteMany({ where: { roleId: id } });
      if (req.body.permissionIds.length > 0) {
        await tx.rolePermission.createMany({
          data: req.body.permissionIds.map((permissionId: string) => ({ roleId: id, permissionId })),
        });
      }
      await recordAuditLog({
        userId: req.user!.id,
        action: 'ROLE_PERMISSIONS_UPDATED',
        module: 'roles',
        entityType: 'Role',
        entityId: id,
        newValues: { permissionIds: req.body.permissionIds },
      }, tx);
    });

    return sendSuccess(res, null, 'Role permissions updated successfully');
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authorize(PERMISSIONS.ROLES_MANAGE), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const role = await prisma.role.findUnique({ where: { id } });
    if (!role) throw new AppError('Role not found', 404);
    if (role.isSystem) {
      throw new AppError('System roles cannot be deleted', 403);
    }
    await prisma.role.delete({ where: { id } });
    return sendSuccess(res, null, 'Role deleted successfully');
  } catch (err) {
    next(err);
  }
});

export default router;
