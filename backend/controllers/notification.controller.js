// backend/controllers/notification.controller.js
import * as notificationService from '../services/notification.service.js';

export async function getNotifications(req, res, next) {
  try {
    const page = req.query.page ? parseInt(req.query.page, 10) : undefined;
    const limit = req.query.limit ? parseInt(req.query.limit, 10) : undefined;
    const data = await notificationService.getMyNotifications(req.user.id, { page, limit });
    res.status(200).json({
      success: true,
      data,
      total: data.total,
      page: data.page,
      limit: data.limit
    });
  } catch (err) {
    next(err);
  }
}

export async function markRead(req, res, next) {
  try {
    const notification = await notificationService.markAsRead(req.params.id, req.user.id);
    res.status(200).json({ success: true, data: notification });
  } catch (err) {
    next(err);
  }
}

export async function markAllRead(req, res, next) {
  try {
    const result = await notificationService.markAllAsRead(req.user.id);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
