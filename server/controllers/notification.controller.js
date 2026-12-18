const Notification = require('../models/Notification');
const { asyncHandler, apiResponse, paginate } = require('../utils/helpers');

const getNotifications = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;
  const { skip, limit: lim } = paginate(page, limit || 20);

  const notifications = await Notification.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(lim);

  const total = await Notification.countDocuments({ userId: req.user._id });
  const unreadCount = await Notification.countDocuments({ userId: req.user._id, isRead: false });

  apiResponse(res, 200, true, 'Notifications retrieved', {
    notifications, unreadCount,
    pagination: { page: parseInt(page) || 1, limit: lim, total, pages: Math.ceil(total / lim) },
  });
});

const markAsRead = asyncHandler(async (req, res) => {
  await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { isRead: true }
  );
  apiResponse(res, 200, true, 'Notification marked as read');
});

const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ userId: req.user._id, isRead: false }, { isRead: true });
  apiResponse(res, 200, true, 'All notifications marked as read');
});

const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await Notification.countDocuments({ userId: req.user._id, isRead: false });
  apiResponse(res, 200, true, 'Unread count', { count });
});

module.exports = { getNotifications, markAsRead, markAllAsRead, getUnreadCount };
