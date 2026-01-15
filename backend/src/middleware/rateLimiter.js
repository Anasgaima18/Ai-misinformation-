const rateLimit = require('express-rate-limit');
const logger = require('../utils/logger');

// Try to use Redis store for distributed rate limiting
let RedisStore;
let redisClient;

const initializeRedisStore = async () => {
  try {
    const { getRedisClient } = require('../config/redis');
    redisClient = getRedisClient();
    if (redisClient) {
      const { default: RedisStoreClass } = await import('rate-limit-redis');
      RedisStore = RedisStoreClass;
      logger.info('Rate limiter using Redis store');
    }
  } catch (error) {
    logger.warn('Redis store not available for rate limiting, using memory store');
  }
};

// Initialize Redis store (non-blocking)
initializeRedisStore();

/**
 * Create rate limiter with optional Redis store
 */
const createRateLimiter = (options) => {
  const baseConfig = {
    standardHeaders: true,
    legacyHeaders: false,
    // Add rate limit info to response headers
    headers: true,
    // Skip OPTIONS requests
    skip: (req) => req.method === 'OPTIONS',
    // Key generator - use user ID if authenticated, otherwise IP
    keyGenerator: (req) => {
      if (req.user?.id) {
        return `user:${req.user.id}`;
      }
      return req.ip || req.headers['x-forwarded-for'] || 'unknown';
    },
  };

  // Use Redis store if available
  if (RedisStore && redisClient) {
    baseConfig.store = new RedisStore({
      sendCommand: (...args) => redisClient.call(...args),
      prefix: 'rl:',
    });
  }

  return rateLimit({
    ...baseConfig,
    ...options,
  });
};

/**
 * General API rate limiter
 * 100 requests per 15 minutes
 */
const apiLimiter = createRateLimiter({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests. Please try again later.',
    },
  },
  handler: (req, res, next, options) => {
    logger.warn('Rate limit exceeded', {
      ip: req.ip,
      path: req.path,
      userId: req.user?.id,
      requestId: req.id,
    });
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests. Please try again later.',
        retryAfter: Math.ceil(options.windowMs / 1000),
      },
    });
  },
});

/**
 * Authentication rate limiter
 * 5 failed attempts per 15 minutes (stricter)
 */
const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'development' ? 50 : 5,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => {
    // Use email/username + IP for auth rate limiting
    const identifier = req.body?.email || req.body?.username || '';
    return `auth:${identifier}:${req.ip}`;
  },
  message: {
    success: false,
    error: {
      code: 'AUTH_RATE_LIMIT_EXCEEDED',
      message: 'Too many authentication attempts. Please try again in 15 minutes.',
    },
  },
  handler: (req, res, next, options) => {
    logger.warn('Auth rate limit exceeded', {
      ip: req.ip,
      email: req.body?.email,
      requestId: req.id,
    });
    res.status(429).json({
      success: false,
      error: {
        code: 'AUTH_RATE_LIMIT_EXCEEDED',
        message: 'Too many authentication attempts. Please try again later.',
        retryAfter: Math.ceil(options.windowMs / 1000),
      },
    });
  },
});

/**
 * Strict rate limiter for sensitive operations
 * 3 attempts per hour
 */
const strictLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3,
  message: {
    success: false,
    error: {
      code: 'STRICT_RATE_LIMIT_EXCEEDED',
      message: 'Too many attempts. Please try again in 1 hour.',
    },
  },
  handler: (req, res, next, options) => {
    logger.warn('Strict rate limit exceeded', {
      ip: req.ip,
      path: req.path,
      requestId: req.id,
    });
    res.status(429).json({
      success: false,
      error: {
        code: 'STRICT_RATE_LIMIT_EXCEEDED',
        message: 'Too many attempts. Please try again later.',
        retryAfter: Math.ceil(options.windowMs / 1000),
      },
    });
  },
});

/**
 * Rate limiter for report submissions
 * 20 reports per hour per user
 */
const reportLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 20,
  keyGenerator: (req) => {
    if (req.user?.id) {
      return `report:${req.user.id}`;
    }
    return `report:${req.ip}`;
  },
  message: {
    success: false,
    error: {
      code: 'REPORT_LIMIT_EXCEEDED',
      message: 'Report submission limit reached. Please try again later.',
    },
  },
  handler: (req, res, next, options) => {
    logger.warn('Report submission limit exceeded', {
      ip: req.ip,
      userId: req.user?.id,
      requestId: req.id,
    });
    res.status(429).json({
      success: false,
      error: {
        code: 'REPORT_LIMIT_EXCEEDED',
        message: 'Report submission limit reached. Please try again later.',
        retryAfter: Math.ceil(options.windowMs / 1000),
      },
    });
  },
});

/**
 * Rate limiter for NLP processing requests
 * 30 requests per minute
 */
const nlpLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 30,
  message: {
    success: false,
    error: {
      code: 'NLP_RATE_LIMIT_EXCEEDED',
      message: 'NLP processing limit reached. Please try again later.',
    },
  },
  handler: (req, res, next, options) => {
    logger.warn('NLP rate limit exceeded', {
      ip: req.ip,
      userId: req.user?.id,
      requestId: req.id,
    });
    res.status(429).json({
      success: false,
      error: {
        code: 'NLP_RATE_LIMIT_EXCEEDED',
        message: 'NLP processing limit reached. Please try again later.',
        retryAfter: Math.ceil(options.windowMs / 1000),
      },
    });
  },
});

/**
 * Dynamic rate limiter based on user tier
 */
const createTieredLimiter = (tierLimits) => {
  return (req, res, next) => {
    const userTier = req.user?.tier || 'free';
    const limit = tierLimits[userTier] || tierLimits.free;
    
    const limiter = createRateLimiter({
      windowMs: limit.windowMs || 15 * 60 * 1000,
      max: limit.max,
      keyGenerator: (req) => `tiered:${userTier}:${req.user?.id || req.ip}`,
    });
    
    return limiter(req, res, next);
  };
};

module.exports = {
  apiLimiter,
  authLimiter,
  strictLimiter,
  reportLimiter,
  nlpLimiter,
  createRateLimiter,
  createTieredLimiter,
};
