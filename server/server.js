const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const { errorHandler } = require('./middleware/error.middleware');
const { verifyAccessToken } = require('./utils/jwt');

// Load env vars reliably relative to server directory
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '.env') });

const app = express();
const server = http.createServer(app);

// Socket.io setup for real-time chat & live events
let io;
try {
  const { Server } = require('socket.io');
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Require verified JWT on every Socket.IO connection
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token || typeof token !== 'string') {
      return next(new Error('Authentication required'));
    }
    try {
      const decoded = verifyAccessToken(token);
      if (!decoded?.id) return next(new Error('Invalid token'));
      socket.userId = String(decoded.id);
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  // Track online users (supports multiple tabs/connections per user)
  const onlineUsers = new Map();

  io.on('connection', (socket) => {
    const joinUserRoom = (userId) => {
      if (!userId) return;
      socket.join(`user:${userId}`);
      if (!onlineUsers.has(userId)) {
        onlineUsers.set(userId, new Set());
      }
      onlineUsers.get(userId).add(socket.id);
      io.emit('online-users', Array.from(onlineUsers.keys()));
    };

    // Auto-join verified user room on connect
    joinUserRoom(socket.userId);

    // Explicit join only reaffirms verified token identity (never trust spoofed userId)
    socket.on('join', () => {
      joinUserRoom(socket.userId);
    });

    // Forward typing indicators strictly with verified senderId
    socket.on('typing', (data) => {
      if (!socket.userId || !data?.receiverId) return;
      io.to(`user:${String(data.receiverId)}`).emit('user-typing', {
        senderId: socket.userId,
        conversationId: data.conversationId,
      });
    });

    socket.on('stop-typing', (data) => {
      if (!socket.userId || !data?.receiverId) return;
      io.to(`user:${String(data.receiverId)}`).emit('user-stop-typing', {
        senderId: socket.userId,
        conversationId: data.conversationId,
      });
    });

    socket.on('disconnect', () => {
      if (socket.userId && onlineUsers.has(socket.userId)) {
        const sockets = onlineUsers.get(socket.userId);
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          onlineUsers.delete(socket.userId);
        }
        io.emit('online-users', Array.from(onlineUsers.keys()));
      }
    });
  });

  app.set('io', io);
  const { setSocketIo } = require('./services/notification.service');
  setSocketIo(io);
  console.log('Socket.io initialized');
} catch (err) {
  console.log('Socket.io not available, chat will work in polling mode');
}

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));

// Rate limiting
const isProd = process.env.NODE_ENV === 'production';
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isProd ? 250 : 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later' },
});
app.use('/api/', limiter);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProd ? 25 : 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Please try again later.' },
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/forgot-password', authLimiter);
app.use('/api/auth/reset-password', authLimiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// API Routes — Existing
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/workers', require('./routes/worker.routes'));
app.use('/api/employers', require('./routes/employer.routes'));
app.use('/api/skills', require('./routes/skill.routes'));
app.use('/api/assessments', require('./routes/assessment.routes'));
app.use('/api/jobs', require('./routes/job.routes'));
app.use('/api/applications', require('./routes/application.routes'));
app.use('/api/feedback', require('./routes/feedback.routes'));
app.use('/api/matching', require('./routes/matching.routes'));
app.use('/api/notifications', require('./routes/notification.routes'));
app.use('/api/admin', require('./routes/admin.routes'));

// API Routes — New Features
app.use('/api/chat', require('./routes/chat.routes'));
app.use('/api/portfolio', require('./routes/portfolio.routes'));
app.use('/api/endorsements', require('./routes/endorsement.routes'));
app.use('/api/bookmarks', require('./routes/bookmark.routes'));
app.use('/api/analytics', require('./routes/analytics.routes'));
app.use('/api/disputes', require('./routes/dispute.routes'));
app.use('/api/leaderboard', require('./routes/leaderboard.routes'));
app.use('/api/escrow', require('./routes/escrow.routes'));
app.use('/api/practical-challenges', require('./routes/practicalChallenge.routes'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'API is running', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Global error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
const startServer = async () => {
  await connectDB();
  const { startEscrowScheduler, processAutoReleaseEscrows } = require('./services/escrow.service');
  await processAutoReleaseEscrows().catch((err) => console.warn('Initial escrow sweep error:', err.message));
  startEscrowScheduler();
  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

if (require.main === module) {
  startServer().catch((error) => {
    console.error('Failed to start server:', error.message);
    process.exitCode = 1;
  });
}

module.exports = app;
