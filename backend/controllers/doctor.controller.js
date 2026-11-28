// backend/controllers/doctor.controller.js
import * as doctorService from '../services/doctor.service.js';

export async function getDoctors(req, res, next) {
  try {
    const doctors = await doctorService.getDoctors(req.query);
    res.status(200).json({ success: true, data: doctors });
  } catch (err) {
    next(err);
  }
}

export async function getDoctorById(req, res, next) {
  try {
    const doctor = await doctorService.getDoctorById(req.params.id);
    res.status(200).json({ success: true, data: doctor });
  } catch (err) {
    next(err);
  }
}

export async function createDoctor(req, res, next) {
  try {
    const doctor = await doctorService.createDoctor(req.body, req.user.id, req.ip);
    res.status(201).json({ success: true, data: doctor });
  } catch (err) {
    next(err);
  }
}

export async function updateDoctor(req, res, next) {
  try {
    const doctor = await doctorService.updateDoctor(req.params.id, req.body, req.user.id, req.ip);
    res.status(200).json({ success: true, data: doctor });
  } catch (err) {
    next(err);
  }
}
