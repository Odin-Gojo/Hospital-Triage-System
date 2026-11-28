// backend/controllers/appointment.controller.js
import * as appointmentService from '../services/appointment.service.js';

export async function book(req, res, next) {
  try {
    const appointmentData = {
      ...req.body,
      patientId: req.user.id,
      patientName: req.body.patientName || req.user.name || 'Patient',
      patientPhone: req.body.patientPhone || req.user.phone || '0000000000'
    };
    const appointment = await appointmentService.bookAppointment(appointmentData);
    res.status(201).json({ success: true, data: appointment });
  } catch (err) {
    next(err);
  }
}

export async function getMyAppointments(req, res, next) {
  try {
    const appointments = await appointmentService.getMyAppointments(req.user.id);
    res.status(200).json({ success: true, data: appointments });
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
      rating: req.body.rating,
      comment: req.body.comment
    });
    res.status(201).json({ success: true, data: feedback });
  } catch (err) {
    next(err);
  }
}
