import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validate } from '../../middleware/validate';
import { PERMISSIONS } from '../../constants/permissions';
import * as ctrl from './products.controller';
import {
  addImageSchema,
  createProductSchema,
  createVariantSchema,
  updateProductSchema,
  updateVariantSchema,
} from './products.validation';

const router = Router();
router.use(authenticate);

router.get('/', authorize(PERMISSIONS.PRODUCTS_READ), ctrl.list);
router.post('/', authorize(PERMISSIONS.PRODUCTS_CREATE), validate({ body: createProductSchema }), ctrl.create);
router.get('/:id', authorize(PERMISSIONS.PRODUCTS_READ), ctrl.getById);
router.patch('/:id', authorize(PERMISSIONS.PRODUCTS_UPDATE), validate({ body: updateProductSchema }), ctrl.update);
router.delete('/:id', authorize(PERMISSIONS.PRODUCTS_DELETE), ctrl.archive);

router.post('/:id/variants', authorize(PERMISSIONS.PRODUCTS_UPDATE), validate({ body: createVariantSchema }), ctrl.createVariant);
router.patch('/:id/variants/:variantId', authorize(PERMISSIONS.PRODUCTS_UPDATE), validate({ body: updateVariantSchema }), ctrl.updateVariant);

router.post('/:id/images', authorize(PERMISSIONS.PRODUCTS_UPDATE), validate({ body: addImageSchema }), ctrl.addImage);
router.delete('/:id/images/:imageId', authorize(PERMISSIONS.PRODUCTS_UPDATE), ctrl.removeImage);

export default router;
