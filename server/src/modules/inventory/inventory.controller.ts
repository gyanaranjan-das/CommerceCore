import { Request, Response, NextFunction } from 'express';
import { sendSuccess } from '../../utils/api-response';
import * as inventoryService from './inventory.service';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const { items, meta } = await inventoryService.listInventory(req.query);
    return sendSuccess(res, items, 'Inventory retrieved successfully', 200, meta);
  } catch (err) {
    next(err);
  }
}

export async function getById(req: Request, res: Response, next: NextFunction) {
  try {
    const item = await inventoryService.getInventoryById(String(req.params.id));
    return sendSuccess(res, item, 'Inventory details retrieved');
  } catch (err) {
    next(err);
  }
}

export async function stockIn(req: Request, res: Response, next: NextFunction) {
  try {
    const updated = await inventoryService.stockIn(req.body, req.user!.id);
    return sendSuccess(res, updated, 'Stock added successfully');
  } catch (err) {
    next(err);
  }
}

export async function adjust(req: Request, res: Response, next: NextFunction) {
  try {
    const updated = await inventoryService.adjustStock(req.body, req.user!.id);
    return sendSuccess(res, updated, 'Stock adjusted successfully');
  } catch (err) {
    next(err);
  }
}

export async function transactions(req: Request, res: Response, next: NextFunction) {
  try {
    const { items, meta } = await inventoryService.listTransactions(req.query);
    return sendSuccess(res, items, 'Inventory transactions retrieved', 200, meta);
  } catch (err) {
    next(err);
  }
}

export async function itemTransactions(req: Request, res: Response, next: NextFunction) {
  try {
    const { items, meta } = await inventoryService.listTransactions(req.query, String(req.params.id));
    return sendSuccess(res, items, 'Item transactions retrieved', 200, meta);
  } catch (err) {
    next(err);
  }
}

export async function lowStock(_req: Request, res: Response, next: NextFunction) {
  try {
    const items = await inventoryService.getLowStockItems();
    return sendSuccess(res, items, 'Low-stock items retrieved');
  } catch (err) {
    next(err);
  }
}

export async function outOfStock(_req: Request, res: Response, next: NextFunction) {
  try {
    const items = await inventoryService.getOutOfStockItems();
    return sendSuccess(res, items, 'Out-of-stock items retrieved');
  } catch (err) {
    next(err);
  }
}

export async function transfer(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await inventoryService.transferStock(req.body, req.user!.id);
    return sendSuccess(res, result, 'Stock transferred between warehouses');
  } catch (err) {
    next(err);
  }
}
