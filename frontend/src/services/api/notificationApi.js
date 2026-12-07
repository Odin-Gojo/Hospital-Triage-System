// frontend/src/services/api/notificationApi.js
import { USE_MOCK, apiRequest } from './httpClient';

export async function getMyNotifications(userId) {
  if (USE_MOCK) {
    const { getStoredState } = await import('../mockStore/initialStore');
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

  return apiRequest('/notifications');
}

export async function markNotificationRead(id) {
  if (USE_MOCK) {
    const { getStoredState, saveStoredState } = await import('../mockStore/initialStore');
    const store = getStoredState();
    const notif = store.notifications.find((n) => n.id === id);
    if (notif) {
      notif.isRead = true;
      saveStoredState(store);
    }
    return { success: true };
  }

  return apiRequest(`/notifications/${id}/read`, { method: 'PUT' });
}

export async function markAllNotificationsRead(userId) {
  if (USE_MOCK) {
    const { getStoredState, saveStoredState } = await import('../mockStore/initialStore');
    const store = getStoredState();
    store.notifications.forEach((n) => {
      if (n.userId === userId) {
        n.isRead = true;
      }
    });
    saveStoredState(store);
    return { success: true };
  }

  return apiRequest('/notifications/read-all', { method: 'PUT' });
}
