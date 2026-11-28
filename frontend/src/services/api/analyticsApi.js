// frontend/src/services/api/analyticsApi.js
import { getStoredState } from '../mockStore/initialStore';
import { apiRequest, isBackendOnline } from './httpClient';

export async function getOverviewStats() {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest('/admin/analytics/overview');
      const d = res.data;
      return {
        success: true,
        data: {
          totalTokens: d.totalTokens,
          completedCount: d.completed,
          activeWaitingCount: d.activeQueues,
          avgWaitMinutes: d.avgWaitTimeMinutes,
          avgConsultMinutes: d.avgConsultationMinutes,
          noShowRate: `${d.noShowRate}%`,
          cancelRate: `${d.cancellationRate}%`,
          activeDoctorsCount: 4,
          departmentsCount: 5
        }
      };
    } catch {
      // Fallback
    }
  }

  await new Promise((r) => setTimeout(r, 100));
  const store = getStoredState();
  const apts = store.appointments || [];

  const totalTokens = apts.length;
  const completed = apts.filter((a) => a.status === 'COMPLETED');
  const cancelled = apts.filter((a) => a.status === 'CANCELLED');
  const noShows = apts.filter((a) => a.status === 'NO_SHOW');
  const activeWaiting = apts.filter((a) => ['WAITING', 'CHECKED_IN'].includes(a.status));

  let totalWaitMinutes = 0;
  let waitCount = 0;
  apts.forEach((a) => {
    if (a.checkInTime && a.calledTime) {
      const waitMs = new Date(a.calledTime) - new Date(a.checkInTime);
      const mins = Math.max(1, Math.round(waitMs / 60000));
      totalWaitMinutes += mins;
      waitCount++;
    }
  });

  const avgWaitMinutes = waitCount > 0 ? Math.round(totalWaitMinutes / waitCount) : 18;

  let totalConsultMinutes = 0;
  let consultCount = 0;
  completed.forEach((a) => {
    if (a.inProgressTime && a.completedTime) {
      const ms = new Date(a.completedTime) - new Date(a.inProgressTime);
      const mins = Math.max(3, Math.round(ms / 60000));
      totalConsultMinutes += mins;
      consultCount++;
    }
  });

  const avgConsultMinutes = consultCount > 0 ? Math.round(totalConsultMinutes / consultCount) : 11;

  const noShowRate = totalTokens > 0 ? ((noShows.length / totalTokens) * 100).toFixed(1) : 0;
  const cancelRate = totalTokens > 0 ? ((cancelled.length / totalTokens) * 100).toFixed(1) : 0;

  return {
    success: true,
    data: {
      totalTokens,
      completedCount: completed.length,
      activeWaitingCount: activeWaiting.length,
      avgWaitMinutes,
      avgConsultMinutes,
      noShowRate: `${noShowRate}%`,
      cancelRate: `${cancelRate}%`,
      activeDoctorsCount: store.doctors.filter((d) => d.status === 'active').length,
      departmentsCount: store.departments.length
    }
  };
}

export async function getPeakHoursData() {
  if (await isBackendOnline()) {
    try {
      const res = await apiRequest('/admin/analytics/peak-hours');
      const data = res.data.map((item) => ({
        hour: item.time,
        tokens: item.count,
        completed: Math.max(0, item.count - 1)
      }));
      return { success: true, data };
    } catch {
      // Fallback
    }
  }

  return {
    success: true,
    data: [
      { hour: '08:00 AM', tokens: 4, completed: 3 },
      { hour: '09:00 AM', tokens: 14, completed: 11 },
      { hour: '10:00 AM', tokens: 22, completed: 16 },
      { hour: '11:00 AM', tokens: 19, completed: 15 },
      { hour: '12:00 PM', tokens: 11, completed: 10 },
      { hour: '01:00 PM', tokens: 6, completed: 5 },
      { hour: '02:00 PM', tokens: 12, completed: 9 },
      { hour: '03:00 PM', tokens: 15, completed: 12 },
      { hour: '04:00 PM', tokens: 9, completed: 8 }
    ]
  };
}

export async function getDepartmentWorkload() {
  const store = getStoredState();
  const depts = store.departments || [];

  const data = depts.map((d) => {
    const docIds = store.doctors.filter((doc) => doc.departmentId === d.id).map((doc) => doc.id);
    const count = (store.appointments || []).filter((a) => docIds.includes(a.doctorId)).length;
    return {
      name: d.name,
      tokens: count || 4
    };
  });

  return { success: true, data };
}

export async function getWeeklyTrends() {
  return {
    success: true,
    data: [
      { day: 'Mon', online: 24, walkIn: 18, total: 42 },
      { day: 'Tue', online: 30, walkIn: 15, total: 45 },
      { day: 'Wed', online: 28, walkIn: 22, total: 50 },
      { day: 'Thu', online: 35, walkIn: 19, total: 54 },
      { day: 'Fri', online: 40, walkIn: 25, total: 65 },
      { day: 'Sat', online: 22, walkIn: 12, total: 34 }
    ]
  };
}
