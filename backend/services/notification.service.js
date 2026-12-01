// backend/services/notification.service.js
import { Notification } from '../models/Notification.js';
import { AppError } from '../middleware/errorHandler.middleware.js';

export async function getMyNotifications(userId, { page, limit } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = page || limit ? (safePage - 1) * safeLimit : 0;
  const effectiveLimit = page || limit ? safeLimit : 50;

  const [notifications, unreadCount, total] = await Promise.all([
    Notification.find({ userId }).sort({ createdAt: -1 }).skip(skip).limit(effectiveLimit),
    Notification.countDocuments({ userId, isRead: false }),
    Notification.countDocuments({ userId })
  ]);

  return {
    notifications: notifications.map((n) => n.toJSON()),
    unreadCount,
    total,
    page: safePage,
    limit: effectiveLimit
  };
}

export async function markAsRead(notificationId, userId) {
  const notification = await Notification.findOne({ _id: notificationId, userId });
  if (!notification) {
    throw new AppError('Notification not found.', 404, 'NOT_FOUND');
  }

  notification.isRead = true;
  await notification.save();
  return notification.toJSON();
}

export async function markAllAsRead(userId) {
  await Notification.updateMany({ userId, isRead: false }, { $set: { isRead: true } });
  return { success: true };
}
