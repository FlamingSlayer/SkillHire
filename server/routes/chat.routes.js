const express = require('express');
const router = express.Router();
const { getConversations, getMessages, sendMessage, markAsRead, getUnreadCount } = require('../controllers/chat.controller');
const { protect } = require('../middleware/auth.middleware');

router.get('/conversations', protect, getConversations);
router.get('/conversations/:conversationId/messages', protect, getMessages);
router.post('/send', protect, sendMessage);
router.put('/conversations/:conversationId/read', protect, markAsRead);
router.get('/unread-count', protect, getUnreadCount);

module.exports = router;
