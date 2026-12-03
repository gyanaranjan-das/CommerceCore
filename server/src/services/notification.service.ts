import { NotificationType, UserStatus } from '@prisma/client';
import { prisma } from '../database/prisma';
import { getIO } from '../sockets/socket.server';
import { SOCKET_EVENTS } from '../sockets/socket.events';

interface CreateNotificationInput {
  type: NotificationType;
  title: string;
  message: string;
  entityType?: string;
  entityId?: string;
  recipientUserIds?: string[];
}

export async function createAndDispatchNotification(input: CreateNotificationInput): Promise<void> {
  try {
    let targetIds = input.recipientUserIds;

    if (!targetIds || targetIds.length === 0) {
      const activeUsers = await prisma.user.findMany({
        where: { status: UserStatus.ACTIVE, deletedAt: null },
        select: { id: true },
      });
      targetIds = activeUsers.map((u) => u.id);
    }

    if (targetIds.length === 0) return;

    const notification = await prisma.notification.create({
      data: {
        type: input.type,
        title: input.title,
        message: input.message,
        entityType: input.entityType,
        entityId: input.entityId,
        recipients: {
          createMany: {
            data: targetIds.map((userId) => ({ userId })),
            skipDuplicates: true,
          },
        },
      },
    });

    const io = getIO();
    if (io) {
      for (const userId of targetIds) {
        io.to(`user:${userId}`).emit(SOCKET_EVENTS.NOTIFICATION_NEW, {
          id: notification.id,
          type: notification.type,
          title: notification.title,
          message: notification.message,
          entityType: notification.entityType,
          entityId: notification.entityId,
          createdAt: notification.createdAt,
        });
      }
    }
  } catch (err) {
    // Notification delivery failure must not roll back or fail a business operation
    console.error('[NotificationService] Error dispatching notification:', err);
  }
}
