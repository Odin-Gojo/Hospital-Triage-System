// backend/controllers/analytics.controller.js
import * as analyticsService from '../services/analytics.service.js';

export async function getOverview(req, res, next) {
  try {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    const data = await analyticsService.getOverview(date);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getPeakHours(req, res, next) {
  try {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    const data = await analyticsService.getPeakHours(date);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getDoctorUtilization(req, res, next) {
  try {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    const data = await analyticsService.getDoctorUtilization(date);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
