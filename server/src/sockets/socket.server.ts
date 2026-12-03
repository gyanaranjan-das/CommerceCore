import { Server as HttpServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';

let io: SocketIOServer | null = null;

export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.CLIENT_URL.split(',').map((u) => u.trim()),
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next();
    }
    try {
      const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as { sub: string };
      socket.data.userId = decoded.sub;
      socket.join(`user:${decoded.sub}`);
    } catch {
      // Allow anonymous/expired socket connection gracefully without crashing
    }
    next();
  });

  io.on('connection', (socket) => {
    if (socket.data.userId) {
      socket.join(`user:${socket.data.userId}`);
    }
  });

  return io;
}

export function getIO(): SocketIOServer | null {
  return io;
}
