// frontend/src/services/api/analyticsApi.js
import { getTodayDateString } from '../../utils/formatTime';
import { USE_MOCK, apiRequest } from './httpClient';

export async function getOverviewStats(date = getTodayDateString()) {
  if (USE_MOCK) {
    const { getStoredState } = await import('../mockStore/initialStore');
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

    const avgWaitMinutes = waitCount > 0 ? Math.round(totalWaitMinutes / waitCount) : null;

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

    const avgConsultMinutes = consultCount > 0 ? Math.round(totalConsultMinutes / consultCount) : null;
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

  const res = await apiRequest(`/admin/analytics/overview?date=${encodeURIComponent(date)}`);
  const d = res.data || {};
  return {
    success: true,
    data: {
      totalTokens: d.totalTokens ?? 0,
      completedCount: d.completed ?? 0,
      activeWaitingCount: d.activeQueues ?? 0,
      avgWaitMinutes: d.avgWaitTimeMinutes ?? null,
      avgConsultMinutes: d.avgConsultationMinutes ?? null,
      noShowRate: `${d.noShowRate ?? 0}%`,
      cancelRate: `${d.cancellationRate ?? 0}%`
    }
  };
}

export async function getPeakHoursData(date = getTodayDateString()) {
  if (USE_MOCK) {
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

  const res = await apiRequest(`/admin/analytics/peak-hours?date=${encodeURIComponent(date)}`);
  const data = (res.data || []).map((item) => ({
    hour: item.time,
    tokens: item.count
  }));
  return { success: true, data };
}

export async function getDoctorUtilization(date = getTodayDateString()) {
  if (USE_MOCK) {
    return {
      success: true,
      data: [
        { name: 'Dr. Chen (Cardio)', served: 18, capacity: 25 },
        { name: 'Dr. Patel (Pedia)', served: 22, capacity: 25 },
        { name: 'Dr. Vance (Gen Med)', served: 27, capacity: 30 },
        { name: 'Dr. Thorne (Ortho)', served: 12, capacity: 18 }
      ]
    };
  }

  const res = await apiRequest(`/admin/analytics/doctor-utilization?date=${encodeURIComponent(date)}`);
  const data = (res.data || []).map((item) => ({
    name: `${item.doctorName} (${item.department || 'OPD'})`,
    served: item.completedTokens ?? 0,
    capacity: Math.max(item.totalTokens ?? 0, 20),
    totalTokens: item.totalTokens ?? 0
  }));
  return { success: true, data };
}

export async function getTrends(days = 7) {
  if (USE_MOCK) {
    return {
      success: true,
      data: [
        { date: 'Mon', total: 42, completed: 38, noShow: 2 },
        { date: 'Tue', total: 45, completed: 40, noShow: 1 },
        { date: 'Wed', total: 50, completed: 44, noShow: 3 }
      ]
    };
  }

  return apiRequest(`/admin/analytics/trends?days=${encodeURIComponent(days)}`);
}

export async function getRecentQueueEvents(limit = 10) {
  if (USE_MOCK) {
    const { getStoredState } = await import('../mockStore/initialStore');
    const store = getStoredState();
    return {
      success: true,
      data: (store.queueEvents || []).slice(-limit).reverse()
    };
  }

  return apiRequest(`/admin/queue-events?limit=${encodeURIComponent(limit)}`);
}
