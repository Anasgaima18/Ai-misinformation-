require('dotenv').config();
const express = require('express');
const http = require('http');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const { v4: uuidv4 } = require('uuid');

// Core configurations
const connectDatabase = require('./config/database');
const { connectRedis, getRedisClient } = require('./config/redis');
const { initializeSocketIO } = require('./config/socket');
const logger = require('./utils/logger');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const { apiLimiter, authLimiter, strictLimiter } = require('./middleware/rateLimiter');

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const reportRoutes = require('./routes/reports');
const classificationRoutes = require('./routes/classifications');
const analyticsRoutes = require('./routes/analytics');
const nlpRoutes = require('./routes/nlp');

const app = express();
const server = http.createServer(app);

// Initialize Socket.IO for real-time features
let io;

// Request ID middleware for distributed tracing
app.use((req, res, next) => {
  req.id = req.headers['x-request-id'] || uuidv4();
  res.setHeader('X-Request-ID', req.id);
  next();
});

// Trust proxy for accurate IP behind load balancer
app.set('trust proxy', 1);

// Enhanced Security Headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'", "ws:", "wss:"],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null,
    },
  },
  crossOriginEmbedderPolicy: false,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
}));

// CORS Configuration
const corsOptions = {
  origin: (origin, callback) => {
    const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000').split(',');
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID', 'X-API-Key'],
  exposedHeaders: ['X-Request-ID', 'X-RateLimit-Limit', 'X-RateLimit-Remaining', 'X-RateLimit-Reset'],
  maxAge: 86400,
};
app.use(cors(corsOptions));
app.use(cookieParser());

// Body parsing with size limits
app.use(express.json({ 
  limit: '10mb',
  verify: (req, res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Data sanitization against NoSQL query injection
app.use(mongoSanitize({
  replaceWith: '_',
  onSanitize: ({ req, key }) => {
    logger.warn(`Sanitized potential NoSQL injection attempt`, {
      requestId: req.id,
      key,
      ip: req.ip,
    });
  },
}));

// Prevent HTTP Parameter Pollution
app.use(hpp({
  whitelist: ['status', 'category', 'page', 'limit', 'sort', 'fields'],
}));

// Compression
app.use(compression({
  filter: (req, res) => {
    if (req.headers['x-no-compression']) return false;
    return compression.filter(req, res);
  },
  level: 6,
}));

// Request logging with correlation ID
const morganFormat = process.env.NODE_ENV === 'production' 
  ? ':remote-addr - :remote-user [:date[clf]] ":method :url HTTP/:http-version" :status :res[content-length] ":referrer" ":user-agent" :response-time ms :req[x-request-id]'
  : 'dev';

app.use(morgan(morganFormat, {
  stream: {
    write: (message) => {
      const trimmed = message.trim();
      if (process.env.NODE_ENV === 'production') {
        logger.http(trimmed);
      } else {
        logger.info(trimmed);
      }
    }
  },
  skip: (req) => req.url === '/health' || req.url === '/ready',
}));

// Rate limiting with different tiers
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/forgot-password', strictLimiter);
app.use('/api/auth/reset-password', strictLimiter);
app.use('/api/', apiLimiter);

// Health check endpoint (no auth, no rate limit)
app.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: process.env.npm_package_version || '1.0.0',
  });
});

// Readiness check (checks dependencies)
app.get('/ready', async (req, res) => {
  const checks = {
    database: false,
    redis: false,
  };

  try {
    const mongoose = require('mongoose');
    checks.database = mongoose.connection.readyState === 1;
  } catch {
    checks.database = false;
  }

  try {
    const redis = getRedisClient();
    if (redis) {
      await redis.ping();
      checks.redis = true;
    }
  } catch {
    checks.redis = false;
  }

  const isReady = checks.database;
  res.status(isReady ? 200 : 503).json({
    success: isReady,
    status: isReady ? 'ready' : 'not ready',
    checks,
    timestamp: new Date().toISOString(),
  });
});

// API version prefix
const API_VERSION = '/api/v1';

// API Routes with versioning
app.use(`${API_VERSION}/auth`, authRoutes);
app.use(`${API_VERSION}/users`, userRoutes);
app.use(`${API_VERSION}/reports`, reportRoutes);
app.use(`${API_VERSION}/classifications`, classificationRoutes);
app.use(`${API_VERSION}/analytics`, analyticsRoutes);
app.use(`${API_VERSION}/nlp`, nlpRoutes);

// Legacy routes (redirect to v1)
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/classifications', classificationRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/nlp', nlpRoutes);

// API documentation endpoint
app.get('/api', (req, res) => {
  res.json({
    success: true,
    name: 'AI Misinformation Reviewer API',
    version: '1.0.0',
    currentVersion: API_VERSION,
    endpoints: {
      auth: `${API_VERSION}/auth`,
      users: `${API_VERSION}/users`,
      reports: `${API_VERSION}/reports`,
      classifications: `${API_VERSION}/classifications`,
      analytics: `${API_VERSION}/analytics`,
      nlp: `${API_VERSION}/nlp`,
    },
    healthCheck: '/health',
    readinessCheck: '/ready',
    documentation: '/docs/api.md',
    websocket: {
      enabled: true,
      path: '/socket.io',
      events: [
        'report:created',
        'report:updated',
        'report:classified',
        'analytics:update',
        'notification',
      ],
    },
  });
});

// 404 handler
app.use(notFoundHandler);

// Global error handler (must be last)
app.use(errorHandler);

// Initialize services and start server
const startServer = async () => {
  const PORT = process.env.PORT || 3001;

  try {
    // Connect to MongoDB
    await connectDatabase();

    // Connect to Redis (optional, continues if fails)
    try {
      await connectRedis();
    } catch (err) {
      logger.warn('Redis connection failed, continuing without Redis:', err.message);
    }

    // Initialize Socket.IO
    io = initializeSocketIO(server);
    app.set('io', io);

    // Start HTTP server
    server.listen(PORT, () => {
      logger.info(`🚀 Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
      logger.info(`📡 REST API: http://localhost:${PORT}${API_VERSION}`);
      logger.info(`🔌 WebSocket: ws://localhost:${PORT}`);
      logger.info(`❤️  Health: http://localhost:${PORT}/health`);
    });

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Graceful shutdown
const gracefulShutdown = async (signal) => {
  logger.info(`${signal} received, starting graceful shutdown...`);

  // Stop accepting new connections
  server.close(async () => {
    logger.info('HTTP server closed');

    try {
      // Close Socket.IO connections
      if (io) {
        io.close();
        logger.info('WebSocket connections closed');
      }

      // Close database connections
      const mongoose = require('mongoose');
      await mongoose.connection.close();
      logger.info('Database connection closed');

      // Close Redis
      const redis = getRedisClient();
      if (redis) {
        await redis.quit();
        logger.info('Redis connection closed');
      }

      logger.info('Graceful shutdown completed');
      process.exit(0);
    } catch (error) {
      logger.error('Error during shutdown:', error);
      process.exit(1);
    }
  });

  // Force shutdown after timeout
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 30000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  gracefulShutdown('uncaughtException');
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Start the server
startServer();

module.exports = { app, server };
