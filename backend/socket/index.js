// backend/socket/index.js
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

let ioInstance = null;

export function initSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: env.CORS_ORIGIN,
      methods: ['GET', 'POST'],
      credentials: true
    }
  });

  // Socket authentication middleware (ARCHITECTURE.md §14)
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];

    // Allow unauthenticated connections only for public live display rooms
    if (!token) {
      socket.user = { role: 'anonymous', isAnonymous: true };
      return next();
    }

    try {
      const decoded = jwt.verify(token, env.JWT_SECRET);
      socket.user = {
        id: decoded.userId || decoded.id,
        userId: decoded.userId || decoded.id,
        role: decoded.role,
        linkedDoctorId: decoded.linkedDoctorId || null,
        isAnonymous: false
      };
      next();
    } catch {
      // If an invalid token was sent, reject the socket handshake
      return next(new Error('Authentication error: invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user;

    // Auto-join personal user room for authenticated users (FR-B12)
    if (user && !user.isAnonymous && user.userId) {
      socket.join(`user:${user.userId}`);
    }

    // Join doctor queue room: doctor:<id>:<date>
    socket.on('join_doctor_queue', ({ doctorId, date }) => {
      if (!doctorId || !date) return;
      const room = `doctor:${doctorId}:${date}`;
      socket.join(room);
    });

    // Leave doctor queue room
    socket.on('leave_doctor_queue', ({ doctorId, date }) => {
      if (!doctorId || !date) return;
      socket.leave(`doctor:${doctorId}:${date}`);
    });

    // Public live display room (read-only, PII-free)
    socket.on('join_live_display', ({ doctorId }) => {
      if (!doctorId) return;
      socket.join(`live:${doctorId}`);
    });

    socket.on('disconnect', () => {
      // Clean disconnect
    });
  });

  ioInstance = io;
  return io;
}

export function getIO() {
  return ioInstance;
}
