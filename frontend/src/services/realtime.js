// frontend/src/services/realtime.js
import { io } from 'socket.io-client';

/**
 * Real-time event bus abstraction (ARCHITECTURE.md §3.4, §5.3, §14 / TICKETS.md SH-M3).
 * Dual-engine: Real Socket.IO client when backend is active,
 * with automatic fallback to local pub-sub for pure offline/demo execution.
 */

const SOCKET_URL = import.meta.env.VITE_WS_URL || 'http://localhost:5000';

class RealtimeBus {
  constructor() {
    this.doctorListeners = new Map(); // doctorId -> Set of callbacks
    this.userListeners = new Map();   // userId -> Set of callbacks
    this.globalListeners = new Set();
    this.socket = null;
    this.isConnected = false;

    this.initSocketClient();
  }

  initSocketClient() {
    try {
      let token = null;
      try {
        const authRaw = localStorage.getItem('smart_hospital_auth');
        if (authRaw) {
          token = JSON.parse(authRaw)?.token;
        }
      } catch {
        // Ignore
      }

      const socket = io(SOCKET_URL, {
        auth: { token },
        autoConnect: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 2000,
        timeout: 5000
      });

      socket.on('connect', () => {
        this.isConnected = true;
        // Re-join active rooms on reconnect
        for (const doctorId of this.doctorListeners.keys()) {
          const today = new Date().toISOString().split('T')[0];
          socket.emit('join_doctor_queue', { doctorId, date: today });
        }
      });

      socket.on('disconnect', () => {
        this.isConnected = false;
      });

      socket.on('connect_error', () => {
        this.isConnected = false;
      });

      // Handle server broadcasts (FR-B11)
      socket.on('QUEUE_UPDATED', (payload) => {
        const doctorId = payload.doctorId;
        if (doctorId) {
          this.notifyDoctorSubscribers(doctorId, 'QUEUE_UPDATED', payload);
        }
      });

      // Handle server user notifications (FR-B12)
      socket.on('NOTIFICATION', (notification) => {
        const userId = notification.userId;
        if (userId) {
          this.notifyUserSubscribers(userId, 'NOTIFICATION', notification);
        }
      });

      this.socket = socket;
    } catch (err) {
      console.warn('[Realtime] Socket.IO initialization skipped, falling back to in-memory bus:', err.message);
    }
  }

  // Subscribe to doctor queue updates (room: `doctor:<doctorId>:<date>`)
  subscribeDoctor(doctorId, callback) {
    if (!this.doctorListeners.has(doctorId)) {
      this.doctorListeners.set(doctorId, new Set());
    }
    this.doctorListeners.get(doctorId).add(callback);

    if (this.socket && this.socket.connected) {
      const today = new Date().toISOString().split('T')[0];
      this.socket.emit('join_doctor_queue', { doctorId, date: today });
    }

    return () => {
      this.unsubscribeDoctor(doctorId, callback);
    };
  }

  unsubscribeDoctor(doctorId, callback) {
    if (this.doctorListeners.has(doctorId)) {
      this.doctorListeners.get(doctorId).delete(callback);
      if (this.doctorListeners.get(doctorId).size === 0) {
        this.doctorListeners.delete(doctorId);
        if (this.socket && this.socket.connected) {
          const today = new Date().toISOString().split('T')[0];
          this.socket.emit('leave_doctor_queue', { doctorId, date: today });
        }
      }
    }
  }

  notifyDoctorSubscribers(doctorId, eventName, payload) {
    const callbacks = this.doctorListeners.get(doctorId);
    if (callbacks) {
      callbacks.forEach((cb) => {
        try {
          cb({ event: eventName, doctorId, data: payload, timestamp: new Date().toISOString() });
        } catch (err) {
          console.error('Realtime callback error:', err);
        }
      });
    }

    this.globalListeners.forEach((cb) => {
      try {
        cb({ event: eventName, doctorId, data: payload, timestamp: new Date().toISOString() });
      } catch (err) {
        console.error('Global realtime callback error:', err);
      }
    });
  }

  // Publish queue update event locally and over socket if available
  publishDoctor(doctorId, eventName, payload) {
    this.notifyDoctorSubscribers(doctorId, eventName, payload);
  }

  // Subscribe to user notifications (room: `user:<userId>`)
  subscribeUser(userId, callback) {
    if (!this.userListeners.has(userId)) {
      this.userListeners.set(userId, new Set());
    }
    this.userListeners.get(userId).add(callback);

    return () => {
      this.unsubscribeUser(userId, callback);
    };
  }

  unsubscribeUser(userId, callback) {
    if (this.userListeners.has(userId)) {
      this.userListeners.get(userId).delete(callback);
    }
  }

  notifyUserSubscribers(userId, eventName, payload) {
    const callbacks = this.userListeners.get(userId);
    if (callbacks) {
      callbacks.forEach((cb) => {
        try {
          cb({ event: eventName, userId, data: payload, timestamp: new Date().toISOString() });
        } catch (err) {
          console.error('User realtime callback error:', err);
        }
      });
    }
  }

  publishUser(userId, eventName, payload) {
    this.notifyUserSubscribers(userId, eventName, payload);
  }

  // Global listener for multi-doctor monitors
  subscribeGlobal(callback) {
    this.globalListeners.add(callback);
    return () => this.globalListeners.delete(callback);
  }
}

export const realtime = new RealtimeBus();
export default realtime;
