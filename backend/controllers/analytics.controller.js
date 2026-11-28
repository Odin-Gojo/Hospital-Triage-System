// backend/controllers/analytics.controller.js
import * as analyticsService from '../services/analytics.service.js';
import { todayInTZ } from '../utils/date.js';

export async function getOverview(req, res, next) {
  try {
    const date = req.query.date || todayInTZ();
    const data = await analyticsService.getOverview(date);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getPeakHours(req, res, next) {
  try {
    const date = req.query.date || todayInTZ();
    const data = await analyticsService.getPeakHours(date);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getDoctorUtilization(req, res, next) {
  try {
    const date = req.query.date || todayInTZ();
    const data = await analyticsService.getDoctorUtilization(date);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getTrends(req, res, next) {
  try {
    const days = parseInt(req.query.days, 10) || 7;
    const data = await analyticsService.getTrends(days);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
