// backend/controllers/hospital.controller.js
import * as hospitalService from '../services/hospital.service.js';

export async function getHospitals(req, res, next) {
  try {
    const hospitals = await hospitalService.getHospitals();
    res.status(200).json({ success: true, data: hospitals });
  } catch (err) {
    next(err);
  }
}

export async function getHospitalById(req, res, next) {
  try {
    const hospital = await hospitalService.getHospitalById(req.params.id);
    res.status(200).json({ success: true, data: hospital });
  } catch (err) {
    next(err);
  }
}

export async function createHospital(req, res, next) {
  try {
    const hospital = await hospitalService.createHospital(req.body, req.user.id, req.ip);
    res.status(201).json({ success: true, data: hospital });
  } catch (err) {
    next(err);
  }
}

export async function updateHospital(req, res, next) {
  try {
    const hospital = await hospitalService.updateHospital(req.params.id, req.body, req.user.id, req.ip);
    res.status(200).json({ success: true, data: hospital });
  } catch (err) {
    next(err);
  }
}
