// backend/routes/admin.routes.js
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/roleGuard.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import * as settingsService from '../services/settings.service.js';
import { User } from '../models/User.js';
import { logAudit } from '../services/audit.service.js';
import * as analyticsController from '../controllers/analytics.controller.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

// Settings Endpoints (B-02)
router.get('/settings', async (req, res, next) => {
  try {
    const settings = await settingsService.getSettings();
    res.status(200).json({ success: true, data: settings });
  } catch (err) {
    next(err);
  }
});

router.put(
  '/settings',
  validateBody([], ['approachingTurnThreshold', 'defaultConsultMinutes', 'noShowGraceMinutes']),
  async (req, res, next) => {
    try {
      const settings = await settingsService.updateSettings(req.body, req.user.id, req.ip);
      res.status(200).json({ success: true, data: settings });
    } catch (err) {
      next(err);
    }
  }
);

// Admin Patients Endpoint (B-03 & S-11)
router.get('/patients', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const query = { role: 'patient' };
    const q = req.query.q ? req.query.q.trim().slice(0, 50) : '';

    if (q) {
      const escaped = q.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
      query.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { phone: { $regex: escaped, $options: 'i' } },
        { email: { $regex: escaped, $options: 'i' } }
      ];
    }

    const [patients, total] = await Promise.all([
      User.find(query).select('-passwordHash').sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(query)
    ]);

    // S-11: Audit log admin reads of the patient list
    await logAudit({
      actorId: req.user.id,
      actorRole: 'admin',
      action: 'VIEW_PATIENT_LIST',
      targetType: 'User',
      targetId: 'PATIENTS',
      details: { page, limit, search: q, totalReturned: patients.length },
      ipAddress: req.ip
    });

    res.status(200).json({
      success: true,
      data: patients.map((p) => p.toJSON()),
      total,
      page,
      limit
    });
  } catch (err) {
    next(err);
  }
});

// Analytics Endpoints (B-04)
router.get('/analytics/overview', analyticsController.getOverview);
router.get('/analytics/peak-hours', analyticsController.getPeakHours);
router.get('/analytics/doctor-utilization', analyticsController.getDoctorUtilization);
router.get('/analytics/trends', analyticsController.getTrends);

export default router;
