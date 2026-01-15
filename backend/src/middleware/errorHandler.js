const logger = require('../utils/logger');
const { formatResponse } = require('../utils/helpers');

/**
 * Custom Application Error class
 */
class AppError extends Error {
  constructor(message, statusCode, code = 'APP_ERROR', details = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    this.timestamp = new Date().toISOString();

    Error.captureStackTrace(this, this.constructor);
  }

  toJSON() {
    return {
      code: this.code,
      message: this.message,
      details: this.details,
      timestamp: this.timestamp,
    };
  }
}

/**
 * Error codes for consistent error handling
 */
const ErrorCodes = {
  // Authentication errors (401)
  UNAUTHORIZED: 'UNAUTHORIZED',
  INVALID_TOKEN: 'INVALID_TOKEN',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  
  // Authorization errors (403)
  FORBIDDEN: 'FORBIDDEN',
  INSUFFICIENT_PERMISSIONS: 'INSUFFICIENT_PERMISSIONS',
  ACCOUNT_DISABLED: 'ACCOUNT_DISABLED',
  
  // Validation errors (400)
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_INPUT: 'INVALID_INPUT',
  INVALID_ID: 'INVALID_ID',
  MISSING_REQUIRED_FIELD: 'MISSING_REQUIRED_FIELD',
  
  // Resource errors (404, 409)
  NOT_FOUND: 'NOT_FOUND',
  RESOURCE_NOT_FOUND: 'RESOURCE_NOT_FOUND',
  ALREADY_EXISTS: 'ALREADY_EXISTS',
  CONFLICT: 'CONFLICT',
  
  // Rate limiting (429)
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  
  // Server errors (500)
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  DATABASE_ERROR: 'DATABASE_ERROR',
  EXTERNAL_SERVICE_ERROR: 'EXTERNAL_SERVICE_ERROR',
};

/**
 * Global error handler middleware
 */
const errorHandler = (err, req, res, next) => {
  // Generate error ID for tracking
  const errorId = `err_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  // Build error context
  const errorContext = {
    errorId,
    requestId: req.id,
    path: req.path,
    method: req.method,
    ip: req.ip,
    userId: req.user?.id || req.user?._id,
    userAgent: req.get('user-agent'),
  };

  // Determine if error is operational (expected) or programming error
  const isOperational = err.isOperational || 
    err.name === 'ValidationError' ||
    err.name === 'CastError' ||
    err.name === 'JsonWebTokenError' ||
    err.name === 'TokenExpiredError';

  // Log error with appropriate level
  if (isOperational) {
    logger.warn('Operational error:', {
      ...errorContext,
      message: err.message,
      code: err.code,
    });
  } else {
    logger.error('Programming error:', {
      ...errorContext,
      message: err.message,
      stack: err.stack,
    });
  }

  // Log to audit log asynchronously (non-blocking)
  logErrorToAudit(err, req, errorId).catch(logErr => 
    logger.error('Failed to log error to audit:', logErr.message)
  );

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(e => ({
      field: e.path,
      message: e.message,
      value: process.env.NODE_ENV === 'development' ? e.value : undefined,
    }));
    return res.status(400).json(
      formatResponse(false, null, 'Validation failed', {
        code: ErrorCodes.VALIDATION_ERROR,
        errorId,
        errors,
      })
    );
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    return res.status(409).json(
      formatResponse(false, null, `${field} already exists`, {
        code: ErrorCodes.ALREADY_EXISTS,
        errorId,
        field,
      })
    );
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json(
      formatResponse(false, null, 'Invalid authentication token', {
        code: ErrorCodes.INVALID_TOKEN,
        errorId,
      })
    );
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json(
      formatResponse(false, null, 'Authentication token has expired', {
        code: ErrorCodes.TOKEN_EXPIRED,
        errorId,
      })
    );
  }

  // Cast error (invalid MongoDB ID)
  if (err.name === 'CastError') {
    return res.status(400).json(
      formatResponse(false, null, 'Invalid ID format', {
        code: ErrorCodes.INVALID_ID,
        errorId,
        field: err.path,
      })
    );
  }

  // Mongoose connection errors
  if (err.name === 'MongooseError' || err.name === 'MongoError') {
    logger.error('Database error:', err);
    return res.status(503).json(
      formatResponse(false, null, 'Database service temporarily unavailable', {
        code: ErrorCodes.DATABASE_ERROR,
        errorId,
      })
    );
  }

  // Handle custom AppError
  if (err instanceof AppError) {
    return res.status(err.statusCode).json(
      formatResponse(false, null, err.message, {
        code: err.code,
        errorId,
        details: err.details,
      })
    );
  }

  // Default error response
  const statusCode = err.statusCode || 500;
  const message = isOperational 
    ? err.message 
    : 'An unexpected error occurred. Please try again later.';
  
  const errorResponse = {
    code: err.code || ErrorCodes.INTERNAL_ERROR,
    errorId,
  };

  // Include stack trace in development
  if (process.env.NODE_ENV === 'development') {
    errorResponse.stack = err.stack;
    errorResponse.originalMessage = err.message;
  }

  res.status(statusCode).json(
    formatResponse(false, null, message, errorResponse)
  );
};

/**
 * Log error to audit log
 */
const logErrorToAudit = async (err, req, errorId) => {
  try {
    const AuditLog = require('../models/AuditLog');
    
    if (req.user) {
      await AuditLog.logError('error_occurred', {
        userId: req.user._id,
        userType: req.user.userType,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      }, {
        errorId,
        code: err.code || 'INTERNAL_ERROR',
        message: err.message,
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
      }, {
        source: 'web_app',
        requestId: req.id,
      });
    }
  } catch (error) {
    // Silently fail - don't let audit logging break the request
    logger.debug('Audit log error:', error.message);
  }
};

/**
 * 404 Not Found handler
 */
const notFoundHandler = (req, res) => {
  const errorId = `err_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  logger.debug('Route not found:', {
    path: req.originalUrl,
    method: req.method,
    ip: req.ip,
  });

  res.status(404).json(
    formatResponse(false, null, `Route ${req.originalUrl} not found`, {
      code: ErrorCodes.NOT_FOUND,
      errorId,
    })
  );
};

/**
 * Async handler wrapper to catch errors in async route handlers
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * Create standardized error
 */
const createError = (message, statusCode, code, details = null) => {
  return new AppError(message, statusCode, code, details);
};

/**
 * Common error factory functions
 */
const errors = {
  unauthorized: (message = 'Unauthorized access') => 
    new AppError(message, 401, ErrorCodes.UNAUTHORIZED),
  
  forbidden: (message = 'Access forbidden') => 
    new AppError(message, 403, ErrorCodes.FORBIDDEN),
  
  notFound: (resource = 'Resource') => 
    new AppError(`${resource} not found`, 404, ErrorCodes.RESOURCE_NOT_FOUND),
  
  badRequest: (message, details = null) => 
    new AppError(message, 400, ErrorCodes.INVALID_INPUT, details),
  
  conflict: (message, details = null) => 
    new AppError(message, 409, ErrorCodes.CONFLICT, details),
  
  internal: (message = 'Internal server error') => 
    new AppError(message, 500, ErrorCodes.INTERNAL_ERROR),
  
  validation: (errors) => 
    new AppError('Validation failed', 400, ErrorCodes.VALIDATION_ERROR, { errors }),
};

module.exports = {
  errorHandler,
  notFoundHandler,
  asyncHandler,
  AppError,
  ErrorCodes,
  createError,
  errors,
};
