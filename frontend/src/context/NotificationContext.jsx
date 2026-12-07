// frontend/src/context/NotificationContext.jsx
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import {
  getMyNotifications,
  markNotificationRead as apiMarkRead,
  markAllNotificationsRead as apiMarkAllRead
} from '../services/api/notificationApi';
import realtime from '../services/realtime';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { currentUser } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((toast) => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    const newToast = { id, ...toast };
    setToasts((prev) => [...prev, newToast]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, toast.duration || 4500);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!currentUser?.id) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const res = await getMyNotifications(currentUser.id);
      setNotifications(res.data?.notifications || []);
      setUnreadCount(res.data?.unreadCount || 0);
    } catch (err) {
      console.error('Failed to load notifications', err);
    }
  }, [currentUser]);

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  // Subscribe to real-time notifications for current user
  useEffect(() => {
    if (!currentUser?.id) return;

    const unsubscribe = realtime.subscribeUser(currentUser.id, (payload) => {
      if (payload.data) {
        setNotifications((prev) => [payload.data, ...prev]);
        setUnreadCount((c) => c + 1);

        const isCallType =
          payload.data.type === 'CALLED' || payload.data.type === 'QUEUE_ALERT';
        addToast({
          title: payload.data.title,
          message: payload.data.message,
          type: isCallType ? 'called' : 'info'
        });
      }
    });

    return () => unsubscribe();
  }, [currentUser, addToast]);

  const markAsRead = async (id) => {
    await apiMarkRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const markAllAsRead = async () => {
    if (!currentUser?.id) return;
    await apiMarkAllRead(currentUser.id);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const value = {
    notifications,
    unreadCount,
    toasts,
    addToast,
    removeToast,
    markAsRead,
    markAllAsRead,
    refreshNotifications
  };

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) throw new Error('useNotifications must be used within a NotificationProvider');
  return context;
}
