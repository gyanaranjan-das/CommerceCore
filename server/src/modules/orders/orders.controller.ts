import { Request, Response, NextFunction } from 'express';
import { sendSuccess } from '../../utils/api-response';
import * as ordersService from './orders.service';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const { items, meta } = await ordersService.listOrders(req.query);
    return sendSuccess(res, items, 'Orders retrieved successfully', 200, meta);
  } catch (err) {
    next(err);
  }
}

export async function getById(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await ordersService.getOrderById(String(req.params.id));
    return sendSuccess(res, order, 'Order retrieved successfully');
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await ordersService.createOrder(req.body, req.user!.id);
    return sendSuccess(res, order, 'Order created successfully', 201);
  } catch (err) {
    next(err);
  }
}

export async function updateStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await ordersService.updateOrderStatus(String(req.params.id), req.body, req.user!.id);
    return sendSuccess(res, order, 'Order status updated successfully');
  } catch (err) {
    next(err);
  }
}

export async function cancel(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await ordersService.cancelOrder(String(req.params.id), req.body.reason, req.user!.id);
    return sendSuccess(res, order, 'Order cancelled and stock released');
  } catch (err) {
    next(err);
  }
}

export async function history(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await ordersService.getOrderById(String(req.params.id));
    return sendSuccess(res, order.statusHistory, 'Order status history retrieved');
  } catch (err) {
    next(err);
  }
}

export async function items(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await ordersService.getOrderById(String(req.params.id));
    return sendSuccess(res, order.items, 'Order items retrieved');
  } catch (err) {
    next(err);
  }
}

export async function invoice(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await ordersService.getOrderById(String(req.params.id));
    return sendSuccess(res, {
      invoiceNumber: `INV-${order.orderNumber}`,
      issuedAt: order.createdAt,
      order,
    }, 'Invoice data generated');
  } catch (err) {
    next(err);
  }
}
