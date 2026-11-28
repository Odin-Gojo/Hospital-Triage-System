// backend/services/analytics.service.js
import { Appointment } from '../models/Appointment.js';
import { Queue } from '../models/Queue.js';
import { Consultation } from '../models/Consultation.js';
import { Doctor } from '../models/Doctor.js';

export async function getOverview(date) {
  const query = date ? { date } : {};

  const [totalAppointments, completedCount, cancelledCount, noShowCount, activeQueues] =
    await Promise.all([
      Appointment.countDocuments(query),
      Appointment.countDocuments({ ...query, status: 'COMPLETED' }),
      Appointment.countDocuments({ ...query, status: 'CANCELLED' }),
      Appointment.countDocuments({ ...query, status: 'NO_SHOW' }),
      Queue.countDocuments({ ...query, status: 'ACTIVE' })
    ]);

  // Compute average consultation duration from completed consultations
  const consultations = await Consultation.find();
  let avgConsultation = 14;
  if (consultations.length > 0) {
    const sum = consultations.reduce((acc, c) => acc + (c.durationMinutes || 0), 0);
    avgConsultation = Math.round(sum / consultations.length);
  }

  // Compute no-show and cancellation rate
  const noShowRate = totalAppointments > 0 ? Math.round((noShowCount / totalAppointments) * 100) : 0;
  const cancellationRate = totalAppointments > 0 ? Math.round((cancelledCount / totalAppointments) * 100) : 0;
  const avgWaitTime = 18; // 18 mins benchmark

  return {
    totalTokens: totalAppointments,
    completed: completedCount,
    activeQueues,
    avgWaitTimeMinutes: avgWaitTime,
    avgConsultationMinutes: avgConsultation,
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
    const h = time.getHours();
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
