// backend/controllers/appointment.controller.js
import * as appointmentService from '../services/appointment.service.js';
import { User } from '../models/User.js';
import { Doctor } from '../models/Doctor.js';
import { AppError } from '../middleware/errorHandler.middleware.js';
import { todayInTZ, isValidDateString } from '../utils/date.js';

export async function book(req, res, next) {
  try {
    const { doctorId, date, slotTime = '09:00 AM' } = req.body;

    // Validate date format (YYYY-MM-DD)
    if (!isValidDateString(date)) {
      throw new AppError('Invalid date format. Expected YYYY-MM-DD.', 400, 'INVALID_DATE');
    }

    // Disallow past date booking in hospital timezone (S-03 / S-09)
    const today = todayInTZ();
    if (date < today) {
      throw new AppError('Cannot book appointments for past dates.', 400, 'DATE_IN_PAST');
    }

    // Verify doctor exists and is active
    const doctor = await Doctor.findById(doctorId);
    if (!doctor || doctor.status === 'inactive') {
      throw new AppError('Doctor not found or currently inactive.', 404, 'DOCTOR_NOT_AVAILABLE');
    }

    // Load patient details directly from User collection (S-03)
    const user = await User.findById(req.user.id);
    if (!user) {
      throw new AppError('User profile not found.', 404, 'USER_NOT_FOUND');
    }

    // Strictly enforce: patient cannot self-assign priority or walk-in type (S-03)
    const appointment = await appointmentService.bookAppointment({
      patientId: user._id,
      patientName: user.name,
      patientPhone: user.phone,
      doctorId,
      date,
      slotTime,
      priority: false,
      type: 'ONLINE'
    });

    res.status(201).json({ success: true, data: appointment });
  } catch (err) {
    next(err);
  }
}

export async function getMyAppointments(req, res, next) {
  try {
    const page = req.query.page ? parseInt(req.query.page, 10) : undefined;
    const limit = req.query.limit ? parseInt(req.query.limit, 10) : undefined;
    const result = await appointmentService.getMyAppointments(req.user.id, { page, limit });
    if (result && result.paginated) {
      return res.status(200).json({
        success: true,
        data: result.items,
        total: result.total,
        page: result.page,
        limit: result.limit
      });
    }
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getAppointmentById(req, res, next) {
  try {
    const appointment = await appointmentService.getAppointmentById(req.params.id, req.user);
    res.status(200).json({ success: true, data: appointment });
  } catch (err) {
    next(err);
  }
}

export async function cancel(req, res, next) {
  try {
    const appointment = await appointmentService.cancelAppointment(req.params.id, req.user);
    res.status(200).json({ success: true, data: appointment });
  } catch (err) {
    next(err);
  }
}

export async function submitFeedback(req, res, next) {
  try {
    const feedback = await appointmentService.submitFeedback({
      appointmentId: req.params.id,
      patientId: req.user.id,
      rating: Number(req.body.rating),
      comment: req.body.comment || ''
    });
    res.status(201).json({ success: true, data: feedback });
  } catch (err) {
    next(err);
  }
}
