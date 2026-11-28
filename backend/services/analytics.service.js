// backend/services/analytics.service.js
import { Appointment } from '../models/Appointment.js';
import { Queue } from '../models/Queue.js';
import { Consultation } from '../models/Consultation.js';
import { Doctor } from '../models/Doctor.js';
import { hourInTZ, todayInTZ } from '../utils/date.js';

export async function getOverview(date) {
  const query = date ? { date } : {};

  const [totalAppointments, completedCount, cancelledCount, noShowCount, activeQueues, appointments] =
    await Promise.all([
      Appointment.countDocuments(query),
      Appointment.countDocuments({ ...query, status: 'COMPLETED' }),
      Appointment.countDocuments({ ...query, status: 'CANCELLED' }),
      Appointment.countDocuments({ ...query, status: 'NO_SHOW' }),
      Queue.countDocuments({ ...(date ? { date } : {}), status: 'ACTIVE' }),
      Appointment.find(query)
    ]);

  // Compute real average wait time (mean of calledTime - checkInTime) (B-04)
  const waitTimes = appointments
    .filter((a) => a.calledTime && a.checkInTime)
    .map((a) => Math.max(0, Math.round((new Date(a.calledTime).getTime() - new Date(a.checkInTime).getTime()) / 60000)));

  const avgWaitTimeMinutes =
    waitTimes.length > 0
      ? Math.round(waitTimes.reduce((sum, v) => sum + v, 0) / waitTimes.length)
      : null;

  // Compute real average consultation duration from consultations for this date filter (B-04)
  const aptIds = appointments.map((a) => a._id);
  const consultations = await Consultation.find({ appointmentId: { $in: aptIds } });

  const avgConsultationMinutes =
    consultations.length > 0
      ? Math.round(consultations.reduce((sum, c) => sum + (c.durationMinutes || 0), 0) / consultations.length)
      : null;

  // Compute rates
  const noShowRate = totalAppointments > 0 ? Math.round((noShowCount / totalAppointments) * 100) : 0;
  const cancellationRate = totalAppointments > 0 ? Math.round((cancelledCount / totalAppointments) * 100) : 0;

  return {
    totalTokens: totalAppointments,
    completed: completedCount,
    activeQueues,
    avgWaitTimeMinutes,
    avgConsultationMinutes,
    noShowRate,
    cancellationRate
  };
}

export async function getPeakHours(date) {
  const query = date ? { date } : {};
  const appointments = await Appointment.find(query);

  const hoursMap = {};
  for (let h = 8; h <= 17; h++) {
    const label = `${h > 12 ? h - 12 : h} ${h >= 12 ? 'PM' : 'AM'}`;
    hoursMap[label] = 0;
  }

  for (const apt of appointments) {
    const time = apt.bookingTime ? new Date(apt.bookingTime) : new Date(apt.createdAt);
    // S-09: Use hourInTZ to calculate hour in configured hospital timezone (default IST)
    const h = hourInTZ(time);
    const label = `${h > 12 ? h - 12 : h} ${h >= 12 ? 'PM' : 'AM'}`;
    if (hoursMap[label] !== undefined) {
      hoursMap[label]++;
    }
  }

  return Object.entries(hoursMap).map(([time, count]) => ({ time, count }));
}

export async function getDoctorUtilization(date) {
  const doctors = await Doctor.find({ status: 'active' }).populate('departmentId', 'name');
  const result = [];

  for (const doc of doctors) {
    const query = { doctorId: doc._id };
    if (date) query.date = date;

    const [total, completed, inProgress] = await Promise.all([
      Appointment.countDocuments(query),
      Appointment.countDocuments({ ...query, status: 'COMPLETED' }),
      Appointment.countDocuments({ ...query, status: 'IN_PROGRESS' })
    ]);

    result.push({
      doctorId: doc._id,
      doctorName: doc.name,
      department: doc.departmentId?.name || 'General',
      totalTokens: total,
      completedTokens: completed,
      inProgress: inProgress,
      avgConsultationTime: doc.avgConsultationTime || 15
    });
  }

  return result;
}

export async function getTrends(days = 7) {
  const numDays = Math.max(1, Math.min(30, Number(days) || 7));
  const results = [];
  const now = new Date();

  for (let i = numDays - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const dateStr = todayInTZ(d);

    const [total, completed, noShow] = await Promise.all([
      Appointment.countDocuments({ date: dateStr }),
      Appointment.countDocuments({ date: dateStr, status: 'COMPLETED' }),
      Appointment.countDocuments({ date: dateStr, status: 'NO_SHOW' })
    ]);

    results.push({
      date: dateStr,
      total,
      completed,
      noShow
    });
  }

  return results;
}
