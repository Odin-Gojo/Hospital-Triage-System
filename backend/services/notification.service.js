// backend/services/notification.service.js
import { Notification } from '../models/Notification.js';
import { AppError } from '../middleware/errorHandler.middleware.js';

export async function getMyNotifications(userId) {
  const notifications = await Notification.find({ userId }).sort({ createdAt: -1 }).limit(50);
  const unreadCount = await Notification.countDocuments({ userId, isRead: false });

  return {
    notifications: notifications.map((n) => n.toJSON()),
    unreadCount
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
