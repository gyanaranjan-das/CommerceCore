import { Request, Response, NextFunction } from 'express';
import { prisma } from '../database/prisma';

export async function idempotency(req: Request, res: Response, next: NextFunction) {
  const key = req.header('Idempotency-Key');
  if (!key || !req.user) {
    return next();
  }

  try {
    const existing = await prisma.idempotencyKey.findUnique({ where: { key } });
    if (existing) {
      return res.status(existing.statusCode).json(existing.responseBody);
    }

    const originalJson = res.json.bind(res);
    res.json = ((body: unknown) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        prisma.idempotencyKey
          .create({
            data: {
              key,
              method: req.method,
              path: req.originalUrl,
              userId: req.user!.id,
              statusCode: res.statusCode,
              responseBody: body as any,
            },
          })
          .catch(() => {
            // Ignore race on duplicate idempotency key persistence
          });
      }
      return originalJson(body);
    }) as typeof res.json;

    next();
  } catch {
    next();
  }
}
