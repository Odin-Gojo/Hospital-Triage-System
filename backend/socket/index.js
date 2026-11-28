// backend/socket/index.js
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

let ioInstance = null;

export function initSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: env.CORS_ORIGIN,
      methods: ['GET', 'POST'],
      credentials: true
    }
  });

  // Socket authentication middleware (ARCHITECTURE.md §14 / S-01)
  io.use(async (socket, next) => {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.split(' ')[1];

    if (!token) {
      socket.user = { role: 'anonymous', isAnonymous: true };
      return next();
    }

    try {
      const decoded = jwt.verify(token, env.JWT_SECRET);
      const userId = decoded.userId || decoded.id;
      const user = await User.findById(userId).select('status role linkedDoctorId');

      if (!user || user.status !== 'active') {
        socket.user = { role: 'anonymous', isAnonymous: true };
        return next();
      }

      socket.user = {
        id: user._id.toString(),
        userId: user._id.toString(),
        role: user.role,
        linkedDoctorId: user.linkedDoctorId ? user.linkedDoctorId.toString() : null,
        isAnonymous: false
      };
      next();
    } catch {
      return next(new Error('Authentication error: invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user || { role: 'anonymous', isAnonymous: true };

    // Auto-join personal user room for authenticated users (FR-B12)
    if (!user.isAnonymous && user.userId) {
      socket.join(`user:${user.userId}`);
    }

    // Staff queue room: staff:doctor:<id>:<date> (S-01)
    // Only: doctor whose linkedDoctorId == id, receptionist, admin
    socket.on('join_staff_queue', ({ doctorId, date }) => {
      if (!doctorId || !date) return;

      if (user.isAnonymous) {
        socket.emit('JOIN_DENIED', {
          room: `staff:doctor:${doctorId}:${date}`,
          message: 'Authentication required for staff queue room'
        });
        return;
      }

      if (user.role === 'doctor') {
        if (!user.linkedDoctorId || user.linkedDoctorId.toString() !== doctorId.toString()) {
          socket.emit('JOIN_DENIED', {
            room: `staff:doctor:${doctorId}:${date}`,
            message: 'Forbidden: You may only access your own staff queue room'
          });
          return;
        }
      } else if (!['receptionist', 'admin'].includes(user.role)) {
        socket.emit('JOIN_DENIED', {
          room: `staff:doctor:${doctorId}:${date}`,
          message: 'Forbidden: Staff role required'
        });
        return;
      }

      socket.join(`staff:doctor:${doctorId}:${date}`);
    });

    // Authenticated patient / general queue room: doctor:<id>:<date> (S-01)
    // Any authenticated user may join; anonymous is rejected with JOIN_DENIED
    socket.on('join_doctor_queue', ({ doctorId, date }) => {
      if (!doctorId || !date) return;

      if (user.isAnonymous) {
        socket.emit('JOIN_DENIED', {
          room: `doctor:${doctorId}:${date}`,
          message: 'Authentication required to subscribe to doctor queue'
        });
        return;
      }

      socket.join(`doctor:${doctorId}:${date}`);

      // If this authenticated user is authorized staff for this doctor, auto-join staff room too
      const isOwnerDoctor = user.role === 'doctor' && user.linkedDoctorId && user.linkedDoctorId.toString() === doctorId.toString();
      const isPrivilegedStaff = user.role === 'receptionist' || user.role === 'admin';
      if (isOwnerDoctor || isPrivilegedStaff) {
        socket.join(`staff:doctor:${doctorId}:${date}`);
      }
    });

    // Leave doctor queue room
    socket.on('leave_doctor_queue', ({ doctorId, date }) => {
      if (!doctorId || !date) return;
      socket.leave(`doctor:${doctorId}:${date}`);
      socket.leave(`staff:doctor:${doctorId}:${date}`);
    });

    // Public live display room (read-only, anyone including anonymous can join)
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
