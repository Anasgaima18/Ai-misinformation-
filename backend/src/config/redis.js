const Redis = require('ioredis');
const logger = require('../utils/logger');

let redisClient = null;
let isRedisAvailable = false;
let subscriber = null;
let publisher = null;

/**
 * Connect to Redis with enterprise configuration
 */
const connectRedis = async () => {
  // Check if Redis should be disabled
  if (process.env.DISABLE_REDIS === 'true') {
    logger.info('Redis is disabled by configuration');
    return null;
  }

  try {
    const redisConfig = {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT) || 6379,
      password: process.env.REDIS_PASSWORD || undefined,
      db: parseInt(process.env.REDIS_DB) || 0,
      
      // Connection settings
      connectTimeout: 5000,
      commandTimeout: 5000,
      
      // Retry strategy
      retryStrategy: (times) => {
        if (times > 10) {
          logger.warn('Redis: Max reconnection attempts reached');
          return null; // Stop retrying
        }
        const delay = Math.min(times * 200, 5000);
        logger.debug(`Redis: Reconnecting in ${delay}ms (attempt ${times})`);
        return delay;
      },
      
      // Connection pool settings
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      enableOfflineQueue: true,
      
      // TLS configuration for production
      ...(process.env.REDIS_TLS === 'true' && {
        tls: {
          rejectUnauthorized: process.env.NODE_ENV === 'production',
        },
      }),
      
      // Cluster configuration (if using Redis Cluster)
      ...(process.env.REDIS_CLUSTER === 'true' && {
        clusterRetryStrategy: (times) => Math.min(times * 100, 3000),
      }),
    };

    // Parse Redis URL if provided
    const redisUrl = process.env.REDIS_URL;
    if (redisUrl) {
      redisClient = new Redis(redisUrl, {
        ...redisConfig,
        lazyConnect: true,
      });
    } else {
      redisClient = new Redis({
        ...redisConfig,
        lazyConnect: true,
      });
    }

    // Event handlers
    redisClient.on('connect', () => {
      logger.info('Redis: Connecting...');
    });

    redisClient.on('ready', () => {
      logger.info('✅ Redis connected and ready');
      isRedisAvailable = true;
    });

    redisClient.on('error', (err) => {
      if (err.code === 'ECONNREFUSED') {
        if (isRedisAvailable) {
          logger.warn('Redis: Connection lost');
          isRedisAvailable = false;
        }
      } else {
        logger.error('Redis error:', err.message);
      }
    });

    redisClient.on('close', () => {
      logger.info('Redis: Connection closed');
      isRedisAvailable = false;
    });

    redisClient.on('reconnecting', (delay) => {
      logger.debug(`Redis: Reconnecting in ${delay}ms`);
    });

    // Connect
    await redisClient.connect();
    isRedisAvailable = true;

    // Create pub/sub clients
    publisher = redisClient.duplicate();
    subscriber = redisClient.duplicate();
    
    await Promise.all([publisher.connect(), subscriber.connect()]);
    logger.info('Redis pub/sub clients ready');

    return redisClient;
  } catch (error) {
    logger.warn('Redis not available:', error.message);
    logger.info('Application will run without Redis caching');
    isRedisAvailable = false;
    return null;
  }
};

/**
 * Get Redis client instance
 */
const getRedisClient = () => {
  return redisClient;
};

/**
 * Check if Redis is connected and ready
 */
const isRedisConnected = () => {
  return isRedisAvailable && redisClient && redisClient.status === 'ready';
};

/**
 * Get publisher client for pub/sub
 */
const getPublisher = () => publisher;

/**
 * Get subscriber client for pub/sub
 */
const getSubscriber = () => subscriber;

/**
 * Cache utility functions
 */
const cache = {
  /**
   * Get cached value
   */
  async get(key) {
    if (!isRedisConnected()) return null;
    try {
      const value = await redisClient.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      logger.debug('Cache get error:', error.message);
      return null;
    }
  },

  /**
   * Set cached value with optional TTL
   */
  async set(key, value, ttlSeconds = 3600) {
    if (!isRedisConnected()) return false;
    try {
      const serialized = JSON.stringify(value);
      if (ttlSeconds > 0) {
        await redisClient.setex(key, ttlSeconds, serialized);
      } else {
        await redisClient.set(key, serialized);
      }
      return true;
    } catch (error) {
      logger.debug('Cache set error:', error.message);
      return false;
    }
  },

  /**
   * Delete cached value
   */
  async del(key) {
    if (!isRedisConnected()) return false;
    try {
      await redisClient.del(key);
      return true;
    } catch (error) {
      logger.debug('Cache del error:', error.message);
      return false;
    }
  },

  /**
   * Delete keys matching pattern
   */
  async delPattern(pattern) {
    if (!isRedisConnected()) return false;
    try {
      const keys = await redisClient.keys(pattern);
      if (keys.length > 0) {
        await redisClient.del(...keys);
      }
      return true;
    } catch (error) {
      logger.debug('Cache delPattern error:', error.message);
      return false;
    }
  },

  /**
   * Increment counter
   */
  async incr(key, ttlSeconds = null) {
    if (!isRedisConnected()) return null;
    try {
      const value = await redisClient.incr(key);
      if (ttlSeconds && value === 1) {
        await redisClient.expire(key, ttlSeconds);
      }
      return value;
    } catch (error) {
      logger.debug('Cache incr error:', error.message);
      return null;
    }
  },

  /**
   * Get or set (cache-aside pattern)
   */
  async getOrSet(key, fetchFn, ttlSeconds = 3600) {
    const cached = await this.get(key);
    if (cached !== null) {
      return cached;
    }
    
    const value = await fetchFn();
    await this.set(key, value, ttlSeconds);
    return value;
  },

  /**
   * Hash operations
   */
  hash: {
    async get(key, field) {
      if (!isRedisConnected()) return null;
      try {
        const value = await redisClient.hget(key, field);
        return value ? JSON.parse(value) : null;
      } catch (error) {
        return null;
      }
    },

    async set(key, field, value) {
      if (!isRedisConnected()) return false;
      try {
        await redisClient.hset(key, field, JSON.stringify(value));
        return true;
      } catch (error) {
        return false;
      }
    },

    async getAll(key) {
      if (!isRedisConnected()) return null;
      try {
        const hash = await redisClient.hgetall(key);
        const result = {};
        for (const [field, value] of Object.entries(hash)) {
          result[field] = JSON.parse(value);
        }
        return result;
      } catch (error) {
        return null;
      }
    },
  },

  /**
   * List operations
   */
  list: {
    async push(key, value) {
      if (!isRedisConnected()) return false;
      try {
        await redisClient.rpush(key, JSON.stringify(value));
        return true;
      } catch (error) {
        return false;
      }
    },

    async range(key, start = 0, end = -1) {
      if (!isRedisConnected()) return [];
      try {
        const items = await redisClient.lrange(key, start, end);
        return items.map(item => JSON.parse(item));
      } catch (error) {
        return [];
      }
    },
  },
};

/**
 * Session store for express-session
 */
const createSessionStore = () => {
  if (!isRedisConnected()) return null;
  
  const session = require('express-session');
  const RedisStore = require('connect-redis').default;
  
  return new RedisStore({
    client: redisClient,
    prefix: 'session:',
    ttl: 86400, // 24 hours
  });
};

/**
 * Pub/Sub helper
 */
const pubsub = {
  async publish(channel, message) {
    if (!publisher) return false;
    try {
      await publisher.publish(channel, JSON.stringify(message));
      return true;
    } catch (error) {
      logger.debug('Pub/sub publish error:', error.message);
      return false;
    }
  },

  async subscribe(channel, callback) {
    if (!subscriber) return false;
    try {
      await subscriber.subscribe(channel, (message) => {
        try {
          const parsed = JSON.parse(message);
          callback(parsed);
        } catch {
          callback(message);
        }
      });
      return true;
    } catch (error) {
      logger.debug('Pub/sub subscribe error:', error.message);
      return false;
    }
  },

  async unsubscribe(channel) {
    if (!subscriber) return false;
    try {
      await subscriber.unsubscribe(channel);
      return true;
    } catch (error) {
      return false;
    }
  },
};

/**
 * Graceful shutdown
 */
const disconnectRedis = async () => {
  try {
    if (subscriber) await subscriber.quit();
    if (publisher) await publisher.quit();
    if (redisClient) await redisClient.quit();
    logger.info('Redis connections closed');
  } catch (error) {
    logger.error('Error closing Redis connections:', error.message);
  }
};

module.exports = { 
  connectRedis, 
  disconnectRedis,
  getRedisClient, 
  isRedisConnected,
  getPublisher,
  getSubscriber,
  cache,
  pubsub,
  createSessionStore,
};
