// frontend/src/services/api/settingsApi.js
import { USE_MOCK, apiRequest } from './httpClient';

export async function getAdminSettings() {
  if (USE_MOCK) {
    const { getStoredState } = await import('../mockStore/initialStore');
    const store = getStoredState();
    return {
      success: true,
      data: store.settings || {
        approachingTurnThreshold: 2,
        defaultConsultMinutes: 15,
        noShowGraceMinutes: 10
      }
    };
  }

  return apiRequest('/admin/settings');
}

export async function updateAdminSettings(updates) {
  const payload = {
    approachingTurnThreshold: Number(updates.approachingTurnThreshold),
    defaultConsultMinutes: Number(updates.defaultConsultMinutes),
    noShowGraceMinutes: Number(updates.noShowGraceMinutes ?? 10)
  };

  if (USE_MOCK) {
    const { getStoredState, saveStoredState } = await import('../mockStore/initialStore');
    const store = getStoredState();
    store.settings = { ...(store.settings || {}), ...payload };
    saveStoredState(store);
    return { success: true, data: store.settings };
  }

  return apiRequest('/admin/settings', {
    method: 'PUT',
    body: payload
  });
}
