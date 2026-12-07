// frontend/src/services/api/patientsApi.js
import { USE_MOCK, apiRequest } from './httpClient';

export async function getAdminPatients({ page = 1, limit = 20, q = '' } = {}) {
  if (USE_MOCK) {
    const { getStoredState } = await import('../mockStore/initialStore');
    const store = getStoredState();
    let list = (store.users || []).filter((u) => u.role === 'patient');
    if (q) {
      const lower = q.toLowerCase();
      list = list.filter(
        (p) =>
          (p.name || '').toLowerCase().includes(lower) ||
          (p.phone || '').includes(q) ||
          (p.email || '').toLowerCase().includes(lower)
      );
    }
    return {
      success: true,
      data: list,
      total: list.length,
      page: 1,
      limit: list.length || 20
    };
  }

  const params = new URLSearchParams();
  params.set('page', String(page));
  params.set('limit', String(limit));
  if (q.trim()) params.set('q', q.trim());

  return apiRequest(`/admin/patients?${params.toString()}`);
}

export async function getPatientAppointmentsForAudit(patientId) {
  if (USE_MOCK) {
    const { getStoredState, saveStoredState } = await import('../mockStore/initialStore');
    const store = getStoredState();
    store.auditLogs.push({
      id: `aud-${Date.now()}`,
      action: 'INSPECT_PATIENT_RECORDS',
      targetType: 'User',
      targetId: patientId,
      timestamp: new Date().toISOString()
    });
    saveStoredState(store);
    return {
      success: true,
      data: (store.appointments || []).filter((a) => a.patientId === patientId)
    };
  }

  return apiRequest(`/admin/patients/${patientId}/appointments`);
}
