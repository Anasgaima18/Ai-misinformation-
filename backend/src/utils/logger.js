const winston = require('winston');
const path = require('path');
const fs = require('fs');

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Custom log levels with priorities
const logLevels = {
  levels: {
    fatal: 0,
    error: 1,
    warn: 2,
    info: 3,
    http: 4,
    debug: 5,
    trace: 6,
  },
  colors: {
    fatal: 'red bold',
    error: 'red',
    warn: 'yellow',
    info: 'green',
    http: 'magenta',
    debug: 'blue',
    trace: 'gray',
  },
};

winston.addColors(logLevels.colors);

// Sanitize sensitive data from logs
const sanitizeData = winston.format((info) => {
  const sensitiveFields = ['password', 'token', 'authorization', 'cookie', 'secret', 'apiKey'];
  
  const sanitize = (obj) => {
    if (!obj || typeof obj !== 'object') return obj;
    
    const sanitized = Array.isArray(obj) ? [...obj] : { ...obj };
    
    for (const key in sanitized) {
      if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
        sanitized[key] = '[REDACTED]';
      } else if (typeof sanitized[key] === 'object') {
        sanitized[key] = sanitize(sanitized[key]);
      }
    }
    return sanitized;
  };
  
  return sanitize(info);
});

// JSON format for production (ELK/CloudWatch compatible)
const jsonFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DDTHH:mm:ss.SSSZ' }),
  winston.format.errors({ stack: true }),
  sanitizeData(),
  winston.format.json()
);

// Pretty console format for development
const consoleFormat = winston.format.combine(
  winston.format.colorize({ all: true }),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, requestId, ...meta }) => {
    let msg = `${timestamp} [${level}]`;
    
    if (requestId) {
      msg += ` [${requestId}]`;
    }
    
    msg += `: ${message}`;
    
    // Add metadata if present
    const metaKeys = Object.keys(meta).filter(k => k !== 'service');
    if (metaKeys.length > 0) {
      const metaObj = {};
      metaKeys.forEach(k => { metaObj[k] = meta[k]; });
      msg += ` ${JSON.stringify(metaObj)}`;
    }
    
    return msg;
  })
);

// Determine log level from environment
const getLogLevel = () => {
  if (process.env.LOG_LEVEL) return process.env.LOG_LEVEL;
  if (process.env.NODE_ENV === 'production') return 'info';
  if (process.env.NODE_ENV === 'test') return 'error';
  return 'debug';
};

// Create logger instance
const logger = winston.createLogger({
  levels: logLevels.levels,
  level: getLogLevel(),
  format: jsonFormat,
  defaultMeta: { 
    service: 'ai-misinformation-reviewer',
    environment: process.env.NODE_ENV || 'development',
    version: process.env.npm_package_version || '1.0.0',
  },
  transports: [
    // Combined log - all levels
    new winston.transports.File({ 
      filename: path.join(logsDir, 'combined.log'),
      maxsize: 10485760, // 10MB
      maxFiles: 10,
      tailable: true,
    }),
    // Error log - errors and above
    new winston.transports.File({ 
      filename: path.join(logsDir, 'error.log'), 
      level: 'error',
      maxsize: 10485760,
      maxFiles: 10,
      tailable: true,
    }),
    // HTTP access log
    new winston.transports.File({ 
      filename: path.join(logsDir, 'access.log'), 
      level: 'http',
      maxsize: 10485760,
      maxFiles: 5,
      tailable: true,
    }),
  ],
  // Don't exit on uncaught exceptions
  exitOnError: false,
});

// Add console transport for non-production environments
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: consoleFormat,
    level: 'debug',
  }));
} else {
  // In production, add console with JSON format for container logs
  logger.add(new winston.transports.Console({
    format: jsonFormat,
  }));
}

// Create a child logger with request context
logger.child = (meta) => {
  return logger.child(meta);
};

// Helper to create request-scoped logger
const createRequestLogger = (req) => {
  return {
    fatal: (message, meta = {}) => logger.fatal(message, { requestId: req.id, ...meta }),
    error: (message, meta = {}) => logger.error(message, { requestId: req.id, ...meta }),
    warn: (message, meta = {}) => logger.warn(message, { requestId: req.id, ...meta }),
    info: (message, meta = {}) => logger.info(message, { requestId: req.id, ...meta }),
    http: (message, meta = {}) => logger.http(message, { requestId: req.id, ...meta }),
    debug: (message, meta = {}) => logger.debug(message, { requestId: req.id, ...meta }),
    trace: (message, meta = {}) => logger.log('trace', message, { requestId: req.id, ...meta }),
  };
};

// Log unhandled errors
logger.stream = {
  write: (message) => {
    logger.http(message.trim());
  },
};

// Performance logging helper
const logPerformance = (operation, startTime, metadata = {}) => {
  const duration = Date.now() - startTime;
  const level = duration > 5000 ? 'warn' : duration > 1000 ? 'info' : 'debug';
  
  logger[level](`Performance: ${operation}`, {
    duration: `${duration}ms`,
    ...metadata,
  });
};

// Audit logging helper
const logAudit = (action, userId, details = {}) => {
  logger.info(`Audit: ${action}`, {
    audit: true,
    userId,
    action,
    ...details,
    timestamp: new Date().toISOString(),
  });
};

// Security event logging
const logSecurityEvent = (event, details = {}) => {
  logger.warn(`Security: ${event}`, {
    security: true,
    event,
    ...details,
    timestamp: new Date().toISOString(),
  });
};

module.exports = logger;
module.exports.createRequestLogger = createRequestLogger;
module.exports.logPerformance = logPerformance;
module.exports.logAudit = logAudit;
module.exports.logSecurityEvent = logSecurityEvent;
