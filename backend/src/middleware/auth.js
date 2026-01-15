const jwt = require('jsonwebtoken');
const User = require('../models/User');
const logger = require('../utils/logger');
const { formatResponse } = require('../utils/helpers');
const { cache } = require('../config/redis');
const { AppError, ErrorCodes } = require('./errorHandler');

// Token blacklist prefix
const TOKEN_BLACKLIST_PREFIX = 'token:blacklist:';

/**
 * Verify JWT token and attach user to request
 */
const authenticate = async (req, res, next) => {
  try {
    // Extract token from header or cookie
    let token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token && req.cookies?.accessToken) {
      token = req.cookies.accessToken;
    }

    if (!token) {
      return res.status(401).json(
        formatResponse(false, null, 'Authentication required', {
          code: ErrorCodes.UNAUTHORIZED
        })
      );
    }

    // Check if token is blacklisted (logged out)
    const isBlacklisted = await cache.get(`${TOKEN_BLACKLIST_PREFIX}${token}`);
    if (isBlacklisted) {
      return res.status(401).json(
        formatResponse(false, null, 'Token has been revoked', {
          code: ErrorCodes.INVALID_TOKEN
        })
      );
    }

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json(
          formatResponse(false, null, 'Token has expired', {
            code: ErrorCodes.TOKEN_EXPIRED
          })
        );
      }
      throw error;
    }

    // Ensure it's an access token
    if (decoded.type && decoded.type !== 'access') {
      return res.status(401).json(
        formatResponse(false, null, 'Invalid token type', {
          code: ErrorCodes.INVALID_TOKEN
        })
      );
    }

    // Find user
    const user = await User.findOne({
      _id: decoded.userId,
      isActive: true,
      isDeleted: false
    });

    if (!user) {
      return res.status(401).json(
        formatResponse(false, null, 'User not found or inactive', {
          code: ErrorCodes.UNAUTHORIZED
        })
      );
    }

    // Check if password was changed after token was issued
    if (user.changedPasswordAfter && user.changedPasswordAfter(decoded.iat)) {
      return res.status(401).json(
        formatResponse(false, null, 'Password changed. Please login again.', {
          code: ErrorCodes.TOKEN_EXPIRED
        })
      );
    }

    // Attach user and token to request
    req.user = user;
    req.token = token;
    req.tokenPayload = decoded;

    // Update last active time (non-blocking)
    User.findByIdAndUpdate(user._id, {
      'activity.lastActive': Date.now()
    }).catch(() => {});

    next();
  } catch (error) {
    logger.error('Authentication error:', {
      error: error.message,
      requestId: req.id
    });
    
    res.status(401).json(
      formatResponse(false, null, 'Invalid authentication token', {
        code: ErrorCodes.INVALID_TOKEN
      })
    );
  }
};

/**
 * Check if user has required user type
 */
const authorize = (...allowedUserTypes) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json(
        formatResponse(false, null, 'Authentication required', {
          code: ErrorCodes.UNAUTHORIZED
        })
      );
    }

    // Admin has access to everything
    if (req.user.userType === 'admin' || req.user.permissions?.includes('admin_access')) {
      return next();
    }

    if (!allowedUserTypes.includes(req.user.userType)) {
      logger.warn('Unauthorized access attempt', {
        userId: req.user._id,
        userType: req.user.userType,
        requiredTypes: allowedUserTypes,
        path: req.path
      });
      
      return res.status(403).json(
        formatResponse(false, null, 'Insufficient permissions to access this resource', {
          code: ErrorCodes.FORBIDDEN
        })
      );
    }

    next();
  };
};

/**
 * Check for specific permission(s)
 */
const checkPermission = (...requiredPermissions) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json(
        formatResponse(false, null, 'Authentication required', {
          code: ErrorCodes.UNAUTHORIZED
        })
      );
    }

    // Admin has all permissions
    if (req.user.permissions?.includes('admin_access')) {
      return next();
    }

    const hasAllPermissions = requiredPermissions.every(
      permission => req.user.permissions?.includes(permission)
    );

    if (!hasAllPermissions) {
      logger.warn('Permission denied', {
        userId: req.user._id,
        userPermissions: req.user.permissions,
        requiredPermissions,
        path: req.path
      });
      
      return res.status(403).json(
        formatResponse(false, null, `Required permissions: ${requiredPermissions.join(', ')}`, {
          code: ErrorCodes.INSUFFICIENT_PERMISSIONS
        })
      );
    }

    next();
  };
};

/**
 * Check for any of the specified permissions
 */
const checkAnyPermission = (...permissions) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json(
        formatResponse(false, null, 'Authentication required', {
          code: ErrorCodes.UNAUTHORIZED
        })
      );
    }

    // Admin has all permissions
    if (req.user.permissions?.includes('admin_access')) {
      return next();
    }

    const hasAnyPermission = permissions.some(
      permission => req.user.permissions?.includes(permission)
    );

    if (!hasAnyPermission) {
      return res.status(403).json(
        formatResponse(false, null, `One of these permissions required: ${permissions.join(', ')}`, {
          code: ErrorCodes.INSUFFICIENT_PERMISSIONS
        })
      );
    }

    next();
  };
};

/**
 * Optional authentication (doesn't fail if no token)
 */
const optionalAuth = async (req, res, next) => {
  try {
    let token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token && req.cookies?.accessToken) {
      token = req.cookies.accessToken;
    }

    if (token) {
      // Check blacklist
      const isBlacklisted = await cache.get(`${TOKEN_BLACKLIST_PREFIX}${token}`);
      if (!isBlacklisted) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findOne({
          _id: decoded.userId,
          isActive: true,
          isDeleted: false
        });

        if (user) {
          req.user = user;
          req.token = token;
          req.tokenPayload = decoded;
        }
      }
    }
  } catch (error) {
    // Silently fail for optional auth
    logger.debug('Optional auth failed:', error.message);
  }
  
  next();
};

/**
 * Require email verification
 */
const requireVerifiedEmail = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json(
      formatResponse(false, null, 'Authentication required', {
        code: ErrorCodes.UNAUTHORIZED
      })
    );
  }

  if (!req.user.emailVerification?.isVerified) {
    return res.status(403).json(
      formatResponse(false, null, 'Please verify your email address first', {
        code: 'EMAIL_NOT_VERIFIED'
      })
    );
  }

  next();
};

/**
 * API key authentication for service-to-service communication
 */
const apiKeyAuth = (req, res, next) => {
  const apiKey = req.header('X-API-Key');
  
  if (!apiKey) {
    return res.status(401).json(
      formatResponse(false, null, 'API key required', {
        code: ErrorCodes.UNAUTHORIZED
      })
    );
  }

  // Validate API key (could be from database or env)
  const validApiKeys = (process.env.API_KEYS || '').split(',');
  
  if (!validApiKeys.includes(apiKey)) {
    logger.warn('Invalid API key attempt', {
      ip: req.ip,
      path: req.path
    });
    
    return res.status(401).json(
      formatResponse(false, null, 'Invalid API key', {
        code: ErrorCodes.UNAUTHORIZED
      })
    );
  }

  // Mark request as service-authenticated
  req.isServiceRequest = true;
  next();
};

/**
 * Combined auth - supports both JWT and API key
 */
const flexibleAuth = async (req, res, next) => {
  const apiKey = req.header('X-API-Key');
  
  if (apiKey) {
    return apiKeyAuth(req, res, next);
  }
  
  return authenticate(req, res, next);
};

module.exports = {
  authenticate,
  authorize,
  checkPermission,
  checkAnyPermission,
  optionalAuth,
  requireVerifiedEmail,
  apiKeyAuth,
  flexibleAuth,
};
