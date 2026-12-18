const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const User = require('../models/User');
const { asyncHandler, apiResponse, paginate } = require('../utils/helpers');

// Get all conversations for logged-in user
const getConversations = asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({
    participants: req.user._id,
  })
    .populate('participants', 'name avatar role')
    .sort({ lastMessageAt: -1 });

  // Add unread count for current user
  const enriched = conversations.map((conv) => ({
    ...conv.toObject(),
    unreadCount: conv.unreadCounts?.get(req.user._id.toString()) || 0,
  }));

  apiResponse(res, 200, true, 'Conversations retrieved', { conversations: enriched });
});

// Get messages for a conversation
const getMessages = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;
  const { page, limit } = req.query;
  const { skip, limit: lim } = paginate(page, limit || 50);

  // Verify user is participant
  const conversation = await Conversation.findOne({
    _id: conversationId,
    participants: req.user._id,
  });

  if (!conversation) {
    return apiResponse(res, 404, false, 'Conversation not found');
  }

  const messages = await Message.find({ conversationId })
    .populate('senderId', 'name avatar')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(lim);

  const total = await Message.countDocuments({ conversationId });

  // Mark messages as read
  await Message.updateMany(
    { conversationId, receiverId: req.user._id, isRead: false },
    { isRead: true, readAt: new Date() }
  );

  // Reset unread count
  if (!conversation.unreadCounts) {
    conversation.unreadCounts = new Map();
  }
  conversation.unreadCounts.set(req.user._id.toString(), 0);
  await conversation.save();

  apiResponse(res, 200, true, 'Messages retrieved', {
    messages: messages.reverse(),
    pagination: { page: parseInt(page) || 1, limit: lim, total, pages: Math.ceil(total / lim) },
  });
});

// Send a message
const sendMessage = asyncHandler(async (req, res) => {
  const { receiverId, content, jobId } = req.body;

  if (!receiverId || typeof content !== 'string' || !content.trim()) {
    return apiResponse(res, 400, false, 'Receiver and non-empty message content are required');
  }
  if (content.length > 5000) {
    return apiResponse(res, 400, false, 'Message content cannot exceed 5000 characters');
  }
  const cleanContent = content.trim();

  if (receiverId === req.user._id.toString()) {
    return apiResponse(res, 400, false, 'Cannot send message to yourself');
  }

  // Verify receiver exists and is active
  const receiver = await User.findById(receiverId);
  if (!receiver || !receiver.isActive) {
    return apiResponse(res, 404, false, 'Receiver not found');
  }

  // Find or create conversation
  let conversation = await Conversation.findOne({
    participants: { $all: [req.user._id, receiverId], $size: 2 },
  });

  if (!conversation) {
    conversation = await Conversation.create({
      participants: [req.user._id, receiverId],
      lastMessage: cleanContent.substring(0, 100),
      lastMessageAt: new Date(),
      unreadCounts: new Map([[receiverId, 1]]),
    });
  } else {
    conversation.lastMessage = cleanContent.substring(0, 100);
    conversation.lastMessageAt = new Date();
    if (!conversation.unreadCounts) {
      conversation.unreadCounts = new Map();
    }
    const currentUnread = conversation.unreadCounts.get(receiverId) || 0;
    conversation.unreadCounts.set(receiverId, currentUnread + 1);
    await conversation.save();
  }

  const message = await Message.create({
    conversationId: conversation._id,
    senderId: req.user._id,
    receiverId,
    content: cleanContent,
    jobId: jobId || null,
  });

  const populated = await Message.findById(message._id).populate('senderId', 'name avatar');

  // Emit real-time message over Socket.io if connected
  const io = req.app.get('io');
  if (io) {
    io.to(`user:${receiverId}`).emit('receive-message', {
      ...populated.toObject(),
      conversationId: conversation._id,
      receiverId,
    });
  }

  apiResponse(res, 201, true, 'Message sent', { message: populated, conversationId: conversation._id });
});

// Mark messages as read
const markAsRead = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;

  const conversation = await Conversation.findOne({
    _id: conversationId,
    participants: req.user._id,
  });

  if (!conversation) {
    return apiResponse(res, 404, false, 'Conversation not found');
  }

  await Message.updateMany(
    { conversationId, receiverId: req.user._id, isRead: false },
    { isRead: true, readAt: new Date() }
  );

  if (!conversation.unreadCounts) {
    conversation.unreadCounts = new Map();
  }
  conversation.unreadCounts.set(req.user._id.toString(), 0);
  await conversation.save();

  apiResponse(res, 200, true, 'Messages marked as read');
});

// Get total unread message count
const getUnreadCount = asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({ participants: req.user._id });
  let total = 0;
  conversations.forEach((conv) => {
    total += conv.unreadCounts?.get(req.user._id.toString()) || 0;
  });
  apiResponse(res, 200, true, 'Unread count retrieved', { count: total });
});

module.exports = { getConversations, getMessages, sendMessage, markAsRead, getUnreadCount };
