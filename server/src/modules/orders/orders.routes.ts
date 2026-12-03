import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validate } from '../../middleware/validate';
import { idempotency } from '../../middleware/idempotency';
import { PERMISSIONS } from '../../constants/permissions';
import * as ctrl from './orders.controller';
import { cancelOrderSchema, createOrderSchema, updateOrderStatusSchema } from './orders.validation';

const router = Router();
router.use(authenticate);

router.get('/', authorize(PERMISSIONS.ORDERS_READ), ctrl.list);
router.post('/', authorize(PERMISSIONS.ORDERS_CREATE), idempotency, validate({ body: createOrderSchema }), ctrl.create);
router.get('/:id', authorize(PERMISSIONS.ORDERS_READ), ctrl.getById);
router.patch('/:id/status', authorize(PERMISSIONS.ORDERS_UPDATE), validate({ body: updateOrderStatusSchema }), ctrl.updateStatus);
router.post('/:id/cancel', authorize(PERMISSIONS.ORDERS_CANCEL), validate({ body: cancelOrderSchema }), ctrl.cancel);
router.get('/:id/history', authorize(PERMISSIONS.ORDERS_READ), ctrl.history);
router.get('/:id/items', authorize(PERMISSIONS.ORDERS_READ), ctrl.items);
router.get('/:id/invoice', authorize(PERMISSIONS.ORDERS_READ), ctrl.invoice);

export default router;
