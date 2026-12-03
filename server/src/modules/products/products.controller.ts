import { Request, Response, NextFunction } from 'express';
import { sendSuccess } from '../../utils/api-response';
import * as productsService from './products.service';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const { items, meta } = await productsService.listProducts(req.query);
    return sendSuccess(res, items, 'Products retrieved successfully', 200, meta);
  } catch (err) {
    next(err);
  }
}

export async function getById(req: Request, res: Response, next: NextFunction) {
  try {
    const product = await productsService.getProductById(String(req.params.id));
    return sendSuccess(res, product, 'Product retrieved successfully');
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const product = await productsService.createProduct(req.body, req.user!.id);
    return sendSuccess(res, product, 'Product created successfully', 201);
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const product = await productsService.updateProduct(String(req.params.id), req.body, req.user!.id);
    return sendSuccess(res, product, 'Product updated successfully');
  } catch (err) {
    next(err);
  }
}

export async function archive(req: Request, res: Response, next: NextFunction) {
  try {
    await productsService.archiveProduct(String(req.params.id), req.user!.id);
    return sendSuccess(res, null, 'Product archived successfully');
  } catch (err) {
    next(err);
  }
}

export async function createVariant(req: Request, res: Response, next: NextFunction) {
  try {
    const variant = await productsService.createVariant(String(req.params.id), req.body, req.user!.id);
    return sendSuccess(res, variant, 'Variant created successfully', 201);
  } catch (err) {
    next(err);
  }
}

export async function updateVariant(req: Request, res: Response, next: NextFunction) {
  try {
    const variant = await productsService.updateVariant(String(req.params.id), String(req.params.variantId), req.body);
    return sendSuccess(res, variant, 'Variant updated successfully');
  } catch (err) {
    next(err);
  }
}

export async function addImage(req: Request, res: Response, next: NextFunction) {
  try {
    const img = await productsService.addProductImage(String(req.params.id), req.body);
    return sendSuccess(res, img, 'Product image added', 201);
  } catch (err) {
    next(err);
  }
}

export async function removeImage(req: Request, res: Response, next: NextFunction) {
  try {
    await productsService.removeProductImage(String(req.params.id), String(req.params.imageId));
    return sendSuccess(res, null, 'Product image removed');
  } catch (err) {
    next(err);
  }
}
