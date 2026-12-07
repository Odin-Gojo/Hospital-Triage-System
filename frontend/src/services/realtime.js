// frontend/src/services/realtime.js
import { io } from 'socket.io-client';
import { getTodayDateString } from '../utils/formatTime';
import { USE_MOCK } from './api/httpClient';

const SOCKET_URL = import.meta.env.VITE_WS_URL || 'http://localhost:5000';

class RealtimeBus {
  constructor() {
    this.doctorListeners = new Map(); // doctorId -> { mode: 'doctor'|'staff'|'live', callbacks: Set }
    this.userListeners = new Map();   // userId -> Set of callbacks
    this.globalListeners = new Set();
    this.connectionListeners = new Set();
    this.socket = null;
    this.currentToken = null;
    this.isConnected = false;
    this.isReconnecting = false;

    // Connect anonymously initially for public live display; AuthContext upgrades with JWT on login/restore
    if (!USE_MOCK) {
      let initialToken = null;
      try {
        const raw = localStorage.getItem('smart_hospital_auth');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.token && !parsed.token.startsWith('mock-') && !parsed.token.startsWith('demo-')) {
            initialToken = parsed.token;
          }
        }
      } catch {
        // Ignore
      }
      this.connect(initialToken);
    }
  }

  notifyConnectionState(connected, reconnecting) {
    this.isConnected = connected;
    this.isReconnecting = reconnecting;
    this.connectionListeners.forEach((cb) => {
      try {
        cb({ isConnected: connected, isReconnecting: reconnecting });
      } catch {
        // Ignore listener errors
      }
    });
  }

  subscribeConnection(callback) {
    this.connectionListeners.add(callback);
    callback({ isConnected: this.isConnected, isReconnecting: this.isReconnecting });
    return () => this.connectionListeners.delete(callback);
  }

  getRoomEventForEntry(mode) {
    if (mode === 'live') return { join: 'join_live_display', leave: null };
    if (mode === 'staff') return { join: 'join_staff_queue', leave: 'leave_doctor_queue' };
    return { join: 'join_doctor_queue', leave: 'leave_doctor_queue' };
  }

  joinActiveDoctorRooms(socket) {
    const today = getTodayDateString();
    for (const [doctorId, entry] of this.doctorListeners.entries()) {
      const { join } = this.getRoomEventForEntry(entry.mode);
      if (join === 'join_live_display') {
        socket.emit('join_live_display', { doctorId });
      } else {
        socket.emit(join, { doctorId, date: today });
      }
    }
  }

  connect(token = null) {
    if (USE_MOCK) return;

    // Avoid recreating identical socket if already connected with same token
    if (this.socket && this.currentToken === token && (this.socket.connected || this.socket.active)) {
      return;
    }

    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }

    this.currentToken = token || null;

    try {
      const socket = io(SOCKET_URL, {
        auth: token ? { token } : {},
        autoConnect: true,
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 2000,
        reconnectionDelayMax: 10000,
        timeout: 8000
      });

      socket.on('connect', () => {
        this.notifyConnectionState(true, false);
        this.joinActiveDoctorRooms(socket);
      });

      socket.on('disconnect', () => {
        this.notifyConnectionState(false, true);
      });

      socket.on('connect_error', () => {
        this.notifyConnectionState(false, true);
      });

      socket.on('JOIN_DENIED', (info) => {
        console.warn('[Realtime] Room join denied:', info?.message || info?.room);
      });

      socket.on('QUEUE_UPDATED', (payload) => {
        const doctorId = payload?.doctorId;
        if (doctorId) {
          this.notifyDoctorSubscribers(doctorId, 'QUEUE_UPDATED', payload);
        }
      });

      socket.on('NOTIFICATION', (notification) => {
        const userId = notification?.userId;
        if (userId) {
          this.notifyUserSubscribers(userId, 'NOTIFICATION', notification);
        }
      });

      this.socket = socket;
    } catch (err) {
      console.warn('[Realtime] Socket.IO initialization failed:', err.message);
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
    this.currentToken = null;
    this.notifyConnectionState(false, false);
  }

  /**
   * Subscribe to doctor queue updates.
   * options.mode: 'doctor' (authenticated patient/doctor), 'staff' (staff room), or 'live' (public display).
   */
  subscribeDoctor(doctorId, callback, options = {}) {
    if (!doctorId) return () => {};
    const mode = options.mode || 'doctor';

    if (!this.doctorListeners.has(doctorId)) {
      this.doctorListeners.set(doctorId, { mode, callbacks: new Set() });
    }
    const entry = this.doctorListeners.get(doctorId);
    entry.mode = mode;
    entry.callbacks.add(callback);

    if (!USE_MOCK && this.socket && this.socket.connected) {
      const today = getTodayDateString();
      const { join } = this.getRoomEventForEntry(mode);
      if (join === 'join_live_display') {
        this.socket.emit('join_live_display', { doctorId });
      } else {
        this.socket.emit(join, { doctorId, date: today });
      }
    }

    return () => {
      this.unsubscribeDoctor(doctorId, callback);
    };
  }

  unsubscribeDoctor(doctorId, callback) {
    const entry = this.doctorListeners.get(doctorId);
    if (!entry) return;
    entry.callbacks.delete(callback);
    if (entry.callbacks.size === 0) {
      this.doctorListeners.delete(doctorId);
      if (!USE_MOCK && this.socket && this.socket.connected) {
        const { leave } = this.getRoomEventForEntry(entry.mode);
        if (leave) {
          const today = getTodayDateString();
          this.socket.emit(leave, { doctorId, date: today });
        }
      }
    }
  }

  notifyDoctorSubscribers(doctorId, eventName, payload) {
    const entry = this.doctorListeners.get(doctorId);
    if (entry) {
      entry.callbacks.forEach((cb) => {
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

  publishDoctor(doctorId, eventName, payload) {
    this.notifyDoctorSubscribers(doctorId, eventName, payload);
  }

  subscribeUser(userId, callback) {
    if (!userId) return () => {};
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

  subscribeGlobal(callback) {
    this.globalListeners.add(callback);
    return () => this.globalListeners.delete(callback);
  }
}

export const realtime = new RealtimeBus();
export default realtime;
