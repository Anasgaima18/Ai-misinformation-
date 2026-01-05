/**
 * Socket.IO Configuration for Real-Time Features
 * Enterprise-grade WebSocket implementation
 */

const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');
const { getRedisClient } = require('./redis');

let io = null;

/**
 * Initialize Socket.IO with the HTTP server
 */
const initializeSocketIO = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: (process.env.CORS_ORIGIN || 'http://localhost:3000').split(','),
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
    transports: ['websocket', 'polling'],
    allowEIO3: true,
  });

  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || 
                    socket.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        // Allow anonymous connections for public events
        socket.user = null;
        return next();
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = decoded;
      socket.userId = decoded.userId || decoded.id;
      next();
    } catch (error) {
      logger.warn('Socket authentication failed:', error.message);
      // Allow connection but mark as unauthenticated
      socket.user = null;
      next();
    }
  });

  // Connection handler
  io.on('connection', (socket) => {
    const userId = socket.userId || 'anonymous';
    logger.info(`Socket connected: ${socket.id} (User: ${userId})`);

    // Join user-specific room for targeted notifications
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
      logger.debug(`User ${socket.userId} joined personal room`);
    }

    // Join role-based rooms
    if (socket.user?.role) {
      socket.join(`role:${socket.user.role}`);
    }
    if (socket.user?.userType) {
      socket.join(`userType:${socket.user.userType}`);
    }

    // Handle room subscriptions
    socket.on('subscribe', (rooms) => {
      if (Array.isArray(rooms)) {
        rooms.forEach(room => {
          // Validate room subscription permissions
          if (canSubscribeToRoom(socket, room)) {
            socket.join(room);
            logger.debug(`Socket ${socket.id} subscribed to: ${room}`);
          }
        });
      }
    });

    socket.on('unsubscribe', (rooms) => {
      if (Array.isArray(rooms)) {
        rooms.forEach(room => {
          socket.leave(room);
          logger.debug(`Socket ${socket.id} unsubscribed from: ${room}`);
        });
      }
    });

    // Handle report updates subscription
    socket.on('report:subscribe', (reportId) => {
      if (reportId) {
        socket.join(`report:${reportId}`);
        logger.debug(`Socket ${socket.id} subscribed to report: ${reportId}`);
      }
    });

    socket.on('report:unsubscribe', (reportId) => {
      if (reportId) {
        socket.leave(`report:${reportId}`);
      }
    });

    // Handle analytics dashboard subscription
    socket.on('analytics:subscribe', () => {
      if (socket.user && hasAnalyticsAccess(socket.user)) {
        socket.join('analytics');
        logger.debug(`Socket ${socket.id} subscribed to analytics`);
      }
    });

    // Ping/pong for connection health
    socket.on('ping', (callback) => {
      if (typeof callback === 'function') {
        callback({ time: Date.now() });
      }
    });

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      logger.info(`Socket disconnected: ${socket.id} (Reason: ${reason})`);
    });

    // Handle errors
    socket.on('error', (error) => {
      logger.error(`Socket error for ${socket.id}:`, error);
    });
  });

  // Set up Redis adapter for horizontal scaling (if Redis available)
  setupRedisAdapter();

  logger.info('🔌 Socket.IO initialized');
  return io;
};

/**
 * Set up Redis adapter for multi-server deployment
 */
const setupRedisAdapter = async () => {
  try {
    const redis = getRedisClient();
    if (redis && io) {
      const { createAdapter } = require('@socket.io/redis-adapter');
      const pubClient = redis.duplicate();
      const subClient = redis.duplicate();
      
      await Promise.all([pubClient.connect(), subClient.connect()]);
      
      io.adapter(createAdapter(pubClient, subClient));
      logger.info('Socket.IO Redis adapter configured');
    }
  } catch (error) {
    logger.warn('Redis adapter not configured:', error.message);
    // Continue without Redis adapter (single server mode)
  }
};

/**
 * Check if user can subscribe to a room
 */
const canSubscribeToRoom = (socket, room) => {
  // Public rooms
  const publicRooms = ['reports:public', 'analytics:public'];
  if (publicRooms.includes(room)) return true;

  // Authenticated user rooms
  if (!socket.user) return false;

  // Admin can subscribe to any room
  if (socket.user.userType === 'admin' || socket.user.role === 'admin') {
    return true;
  }

  // Role-specific rooms
  if (room.startsWith('role:') || room.startsWith('userType:')) {
    return true;
  }

  // Report-specific rooms (user must have access)
  if (room.startsWith('report:')) {
    return true; // Additional validation can be added
  }

  return false;
};

/**
 * Check if user has analytics access
 */
const hasAnalyticsAccess = (user) => {
  const analyticsRoles = ['admin', 'reviewer', 'analyst'];
  const analyticsTypes = ['admin', 'reviewer', 'government'];
  
  return analyticsRoles.includes(user.role) || 
         analyticsTypes.includes(user.userType) ||
         user.permissions?.includes('access_analytics');
};

/**
 * Get Socket.IO instance
 */
const getIO = () => {
  if (!io) {
    throw new Error('Socket.IO not initialized');
  }
  return io;
};

/**
 * Emit event to specific user
 */
const emitToUser = (userId, event, data) => {
  if (io) {
    io.to(`user:${userId}`).emit(event, data);
  }
};

/**
 * Emit event to all users with a specific role
 */
const emitToRole = (role, event, data) => {
  if (io) {
    io.to(`role:${role}`).emit(event, data);
  }
};

/**
 * Emit event to all users with a specific user type
 */
const emitToUserType = (userType, event, data) => {
  if (io) {
    io.to(`userType:${userType}`).emit(event, data);
  }
};

/**
 * Emit event to report subscribers
 */
const emitToReport = (reportId, event, data) => {
  if (io) {
    io.to(`report:${reportId}`).emit(event, data);
  }
};

/**
 * Emit analytics update to all subscribers
 */
const emitAnalyticsUpdate = (data) => {
  if (io) {
    io.to('analytics').emit('analytics:update', data);
  }
};

/**
 * Broadcast event to all connected clients
 */
const broadcast = (event, data) => {
  if (io) {
    io.emit(event, data);
  }
};

/**
 * Get connected clients count
 */
const getConnectedClientsCount = async () => {
  if (io) {
    const sockets = await io.fetchSockets();
    return sockets.length;
  }
  return 0;
};

module.exports = {
  initializeSocketIO,
  getIO,
  emitToUser,
  emitToRole,
  emitToUserType,
  emitToReport,
  emitAnalyticsUpdate,
  broadcast,
  getConnectedClientsCount,
};
