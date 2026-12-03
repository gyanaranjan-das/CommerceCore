import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validate } from '../../middleware/validate';
import { idempotency } from '../../middleware/idempotency';
import { PERMISSIONS } from '../../constants/permissions';
import * as ctrl from './inventory.controller';
import { adjustmentSchema, stockInSchema, transferSchema } from './inventory.validation';

const router = Router();
router.use(authenticate);

router.get('/', authorize(PERMISSIONS.INVENTORY_READ), ctrl.list);
router.get('/transactions', authorize(PERMISSIONS.INVENTORY_READ), ctrl.transactions);
router.get('/low-stock', authorize(PERMISSIONS.INVENTORY_READ), ctrl.lowStock);
router.get('/out-of-stock', authorize(PERMISSIONS.INVENTORY_READ), ctrl.outOfStock);
router.post('/stock-in', authorize(PERMISSIONS.INVENTORY_ADJUST), idempotency, validate({ body: stockInSchema }), ctrl.stockIn);
router.post('/adjustments', authorize(PERMISSIONS.INVENTORY_ADJUST), idempotency, validate({ body: adjustmentSchema }), ctrl.adjust);
router.post('/transfers', authorize(PERMISSIONS.INVENTORY_TRANSFER), idempotency, validate({ body: transferSchema }), ctrl.transfer);
router.get('/:id', authorize(PERMISSIONS.INVENTORY_READ), ctrl.getById);
router.get('/:id/transactions', authorize(PERMISSIONS.INVENTORY_READ), ctrl.itemTransactions);

export default router;
