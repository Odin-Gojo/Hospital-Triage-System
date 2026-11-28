// frontend/src/services/api/notificationApi.js
import { getStoredState, saveStoredState } from '../mockStore/initialStore';
import { apiRequest, isBackendOnline } from './httpClient';

export async function getMyNotifications(userId) {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest('/notifications');
      return res;
    } catch (err) {
      console.warn('[notificationApi] Real API failed, falling back to mock store:', err.message);
    }
  }

  const store = getStoredState();
  const list = (store.notifications || [])
    .filter((n) => n.userId === userId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const unreadCount = list.filter((n) => !n.isRead).length;

  return {
    success: true,
    data: {
      notifications: list,
      unreadCount
    }
  };
}

export async function markNotificationRead(id) {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest(`/notifications/${id}/read`, { method: 'PUT' });
      return res;
    } catch {
      // Fallback
    }
  }

  const store = getStoredState();
  const notif = store.notifications.find((n) => n.id === id);
  if (notif) {
    notif.isRead = true;
    saveStoredState(store);
  }
  return { success: true };
}

export async function markAllNotificationsRead(userId) {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest('/notifications/read-all', { method: 'PUT' });
      return res;
    } catch {
      // Fallback
    }
  }

  const store = getStoredState();
  store.notifications.forEach((n) => {
    if (n.userId === userId) {
      n.isRead = true;
    }
  });
  saveStoredState(store);
  return { success: true };
}
