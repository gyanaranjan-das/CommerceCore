import { Prisma } from '@prisma/client';
import { prisma } from '../../database/prisma';

export interface AuditInput {
  userId?: string | null;
  action: string;
  module: string;
  entityType: string;
  entityId?: string | null;
  oldValues?: unknown;
  newValues?: unknown;
  ipAddress?: string;
  userAgent?: string;
}

export async function recordAuditLog(
  input: AuditInput,
  tx?: Prisma.TransactionClient
): Promise<void> {
  const client = tx ?? prisma;
  await client.activityLog.create({
    data: {
      userId: input.userId ?? null,
      action: input.action,
      module: input.module,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      oldValues: input.oldValues !== undefined ? (input.oldValues as Prisma.InputJsonValue) : undefined,
      newValues: input.newValues !== undefined ? (input.newValues as Prisma.InputJsonValue) : undefined,
      ipAddress: input.ipAddress ?? null,
      userAgent: input.userAgent ?? null,
    },
  });
}
