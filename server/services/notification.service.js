const Notification = require('../models/Notification');

let socketIo = null;
const setSocketIo = (ioInstance) => {
  socketIo = ioInstance;
};

/**
 * Create a notification for a user
 */
const createNotification = async (userId, type, title, message, entityType = null, entityId = null) => {
  try {
    const notification = await Notification.create({
      userId,
      type,
      title,
      message,
      data: entityType ? { entityType, entityId } : undefined,
    });
    if (socketIo && userId) {
      socketIo.to(`user:${userId.toString()}`).emit('new-notification', notification);
    }
    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
  }
};

/**
 * Create notifications for multiple users
 */
const createBulkNotifications = async (userIds, type, title, message, entityType = null, entityId = null) => {
  try {
    const notifications = userIds.map((userId) => ({
      userId,
      type,
      title,
      message,
      data: entityType ? { entityType, entityId } : undefined,
    }));
    const created = await Notification.insertMany(notifications);
    if (socketIo) {
      created.forEach((notif) => {
        if (notif.userId) {
          socketIo.to(`user:${notif.userId.toString()}`).emit('new-notification', notif);
        }
      });
    }
  } catch (error) {
    console.error('Error creating bulk notifications:', error);
  }
};

module.exports = { createNotification, createBulkNotifications, setSocketIo };
