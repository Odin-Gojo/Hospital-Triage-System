// backend/controllers/schedule.controller.js
import * as doctorService from '../services/doctor.service.js';

export async function getSchedule(req, res, next) {
  try {
    const schedules = await doctorService.getDoctorSchedule(req.params.id);
    res.status(200).json({ success: true, data: schedules });
  } catch (err) {
    next(err);
  }
}

export async function updateSchedule(req, res, next) {
  try {
    const schedules = await doctorService.updateDoctorSchedule(
      req.params.id,
      req.body.schedules || req.body,
      req.user.id,
      req.ip
    );
    res.status(200).json({ success: true, data: schedules });
  } catch (err) {
    next(err);
  }
}
