import { AddressType, OrderStatus, PaymentStatus } from '@prisma/client';
import { z } from 'zod';

const orderAddressSchema = z.object({
  addressType: z.nativeEnum(AddressType).default(AddressType.SHIPPING),
  recipientName: z.string().trim().min(1).max(150),
  phone: z.string().trim().min(1).max(20),
  addressLine1: z.string().trim().min(1).max(255),
  addressLine2: z.string().max(255).optional(),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().min(1).max(100),
  postalCode: z.string().trim().min(1).max(20),
  country: z.string().trim().min(1).max(100),
});

export const createOrderSchema = z.object({
  customerId: z.string().uuid(),
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        variantId: z.string().uuid().nullable().optional(),
        quantity: z.coerce.number().int().positive(),
        discountAmount: z.coerce.number().nonnegative().default(0),
      })
    )
    .min(1, 'Order must contain at least one item'),
  discountAmount: z.coerce.number().nonnegative().default(0),
  taxAmount: z.coerce.number().nonnegative().default(0),
  shippingAmount: z.coerce.number().nonnegative().default(0),
  currency: z.string().length(3).default('INR'),
  paymentStatus: z.nativeEnum(PaymentStatus).default(PaymentStatus.UNPAID),
  notes: z.string().optional(),
  addresses: z.array(orderAddressSchema).optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.nativeEnum(OrderStatus),
  paymentStatus: z.nativeEnum(PaymentStatus).optional(),
  note: z.string().max(500).optional(),
});

export const cancelOrderSchema = z.object({
  reason: z.string().trim().min(3, 'Cancellation reason is required').max(500),
});
