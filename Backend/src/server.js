require('dotenv').config();

const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const { sendSuccess, sendError } = require('./utils/response');
const { initSocket } = require('./utils/socket');
const { startCronJobs } = require('./utils/cronJobs');

// Route modules
const authRoutes    = require('./routes/authRoutes');
const listingRoutes = require('./routes/listingRoutes');
const requestRoutes = require('./routes/requestRoutes');
const escrowRoutes  = require('./routes/escrowRoutes');
const aiRoutes      = require('./routes/aiRoutes');
const reviewRoutes  = require('./routes/reviewRoutes');
const messageRoutes = require('./routes/messageRoutes');
const disputeRoutes = require('./routes/disputeRoutes');
const uploadRoutes  = require('./routes/uploadRoutes');
const paymentRoutes = require('./routes/paymentRoutes');

// ── App Setup ──────────────────────────────────────────────────────────────────
const app = express();
const httpServer = http.createServer(app); // HTTP server for Socket.io

// ── Security Middleware ────────────────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));

// ── Rate Limiting ──────────────────────────────────────────────────────────────
const generalLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200, standardHeaders: true, legacyHeaders: false });
const authLimiter    = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });
const aiLimiter      = rateLimit({ windowMs: 15 * 60 * 1000, max: 30 });

app.use('/api/', generalLimiter);
app.use('/api/auth/', authLimiter);
app.use('/api/ai/', aiLimiter);

app.use(morgan(process.env.NODE_ENV === 'development' ? 'dev' : 'combined'));
app.use(express.json({ limit: '20kb' }));
app.use(cookieParser());

// ── Health Check ──────────────────────────────────────────────────────────────
app.get('/api/health', async (req, res) => {
  const mongoose = require('mongoose');
  return sendSuccess(res, 200, {
    status: 'ok',
    timestamp: new Date().toISOString(),
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    environment: process.env.NODE_ENV,
    features: {
      socketIO: true,
      cronJobs: true,
      rateLimiting: true,
      geoSearch: true,
      reviews: true,
      chat: true,
      disputes: true,
      cloudinaryUpload: !!process.env.CLOUDINARY_CLOUD_NAME,
      geminiAI: !!(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.startsWith('AIza')),
      vectorSearch: process.env.ENABLE_VECTOR_SEARCH === 'true',
    },
  });
});

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/auth',     authRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/escrow',   escrowRoutes);
app.use('/api/ai',       aiRoutes);
app.use('/api/reviews',  reviewRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/disputes', disputeRoutes);
app.use('/api/upload',   uploadRoutes);
app.use('/api/payments', paymentRoutes);

// ── 404 + Error Handlers ──────────────────────────────────────────────────────
app.use((req, res) => sendError(res, 404, `Route ${req.originalUrl} not found`, 'ROUTE_NOT_FOUND'));
app.use(errorHandler);

// ── Start Server ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  const io = initSocket(httpServer);
  app.set('io', io);  // accessible in controllers via req.app.get('io')

  startCronJobs(io);  // background jobs with Socket.io notifications

  httpServer.listen(PORT, () => {
    console.log(`\n🚀 CirculateX API  →  http://localhost:${PORT}`);
    console.log(`🔗 Health          →  http://localhost:${PORT}/api/health`);
    console.log(`🔌 Socket.io       →  enabled`);
    console.log(`🛡️  Rate Limiting   →  enabled (200/15m general | 20/15m auth | 30/15m AI)`);
    console.log(`🗺️  Geo Search      →  GET /api/listings/nearby?lat=&lng=&radius=`);
    console.log(`⭐ Reviews         →  POST /api/reviews`);
    console.log(`💬 Chat            →  GET/POST /api/messages/:requestId`);
    console.log(`⚖️  Disputes        →  POST /api/disputes`);
    console.log(`☁️  Upload          →  POST /api/upload/image\n`);
  });
};

startServer();
