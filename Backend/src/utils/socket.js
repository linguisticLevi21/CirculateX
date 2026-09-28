/**
 * utils/socket.js
 *
 * Socket.io server setup.
 * Call initSocket(httpServer) once, returns the io instance.
 *
 * ROOMS:
 *  - user_<userId>        : personal notification room, joined on auth
 *  - request_<requestId>  : per-conversation chat room
 *
 * EVENTS emitted to clients:
 *  - new_message          : real-time chat message
 *  - notification         : system notification (request update, dispute, etc.)
 *  - request_updated      : borrow request status changed
 */

const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

let io;

const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
  });

  // ── Auth middleware ──────────────────────────────────────────────────────────
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) {
      // Allow unauthenticated connections for public features
      socket.userId = null;
      return next();
    }
    try {
      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      socket.userId = decoded.userId;
      next();
    } catch {
      socket.userId = null;
      next(); // Don't block — some features are public
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id} | User: ${socket.userId || 'anon'}`);

    // Join personal notification room on connect
    if (socket.userId) {
      socket.join(`user_${socket.userId}`);
    }

    // Join a request chat room
    socket.on('join_request_room', (requestId) => {
      socket.join(`request_${requestId}`);
    });

    socket.on('leave_request_room', (requestId) => {
      socket.leave(`request_${requestId}`);
    });

    // Typing indicators
    socket.on('typing', ({ requestId }) => {
      socket.to(`request_${requestId}`).emit('typing', { userId: socket.userId });
    });

    socket.on('stop_typing', ({ requestId }) => {
      socket.to(`request_${requestId}`).emit('stop_typing', { userId: socket.userId });
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};

const getIO = () => {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
};

module.exports = { initSocket, getIO };
