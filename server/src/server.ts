import http from 'http';
import { createApp } from './app';
import { env } from './config/env';
import { prisma } from './database/prisma';
import { initSocketServer } from './sockets/socket.server';

async function bootstrap() {
  const app = createApp();
  const httpServer = http.createServer(app);
  initSocketServer(httpServer);

  await prisma.$connect();
  console.log('PostgreSQL connected via Prisma');

  httpServer.listen(env.PORT, () => {
    console.log(`CommerceCore API listening on http://localhost:${env.PORT}`);
    console.log(`Swagger docs available at http://localhost:${env.PORT}/api-docs`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start CommerceCore server:', err);
  process.exit(1);
});
