const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const logger = require('../utils/logger');
const { cache } = require('../config/redis');
const { AppError, ErrorCodes } = require('../middleware/errorHandler');
const { emitToUser } = require('../config/socket');

// Token blacklist key prefix
const TOKEN_BLACKLIST_PREFIX = 'token:blacklist:';
const REFRESH_TOKEN_PREFIX = 'refresh:';

/**
 * Register a new user
 */
const registerUser = async (userData, metadata = {}) => {
  const { username, email, password, userType, profile } = userData;

  // Check if user already exists
  const existingUser = await User.findOne({ 
    $or: [{ email: email.toLowerCase() }, { username }],
    isDeleted: false
  });

  if (existingUser) {
    if (existingUser.email === email.toLowerCase()) {
      throw new AppError('Email already registered', 409, ErrorCodes.ALREADY_EXISTS);
    }
    throw new AppError('Username already taken', 409, ErrorCodes.ALREADY_EXISTS);
  }

  // Validate password strength
  validatePasswordStrength(password);

  // Set default permissions based on user type
  const permissions = getDefaultPermissions(userType);

  // Create user
  const user = new User({
    username,
    email: email.toLowerCase(),
    password, // Will be hashed by pre-save middleware
    userType: userType || 'citizen',
    profile: profile || {},
    permissions,
    metadata: {
      source: metadata.source || 'web',
      referrer: metadata.referrer,
      campaign: metadata.campaign
    }
  });

  // Generate email verification token
  const verificationToken = user.createEmailVerificationToken();
  await user.save();

  // Log registration
  await AuditLog.logAction(
    'user_registration',
    { userId: user._id, userType: user.userType, isSystemAction: false },
    { entityType: 'user', entityId: user._id.toString() },
    { description: `New user registered: ${username}` }
  ).catch(err => logger.warn('Failed to log registration:', err.message));

  logger.info('New user registered', { 
    userId: user._id, 
    username, 
    email: user.email,
    userType: user.userType 
  });

  // Generate tokens
  const { accessToken, refreshToken } = await generateTokenPair(user);

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken,
    verificationToken, // For email verification
    message: 'Registration successful. Please verify your email.'
  };
};

/**
 * Login user with enhanced security
 */
const loginUser = async (email, password, context = {}) => {
  const { ipAddress, userAgent, deviceId } = context;

  // Find user with password field
  const user = await User.findOne({ 
    email: email.toLowerCase(),
    isDeleted: false
  }).select('+password');

  // Debug logging
  logger.debug('Login attempt', { 
    email: email.toLowerCase(), 
    userFound: !!user,
    hasPassword: user ? !!user.password : false 
  });

  if (!user) {
    // Log failed attempt for security monitoring
    logger.warn('Login attempt with unknown email', { email, ip: ipAddress });
    throw new AppError('Invalid credentials', 401, ErrorCodes.INVALID_CREDENTIALS);
  }

  // Check if account is locked
  if (user.isLocked()) {
    const lockRemaining = Math.ceil((user.security.lockoutUntil - Date.now()) / 60000);
    logger.warn('Login attempt on locked account', { userId: user._id, ip: ipAddress });
    throw new AppError(
      `Account is temporarily locked. Try again in ${lockRemaining} minutes.`,
      423,
      'ACCOUNT_LOCKED'
    );
  }

  // Check if account is active
  if (!user.isActive) {
    throw new AppError('Account is deactivated', 403, ErrorCodes.ACCOUNT_DISABLED);
  }

  // Debug: Log password info
  logger.debug('Password check', {
    providedPasswordLength: password?.length,
    storedPasswordExists: !!user.password,
    storedPasswordLength: user.password?.length
  });

  // Verify password
  const isPasswordValid = await user.comparePassword(password);
  
  logger.debug('Password comparison result', { isPasswordValid });

  if (!isPasswordValid) {
    await user.incLoginAttempts();
    logger.warn('Failed login attempt', { userId: user._id, ip: ipAddress });
    
    const remainingAttempts = Math.max(0, 5 - (user.security.failedLoginAttempts + 1));
    if (remainingAttempts > 0) {
      throw new AppError(
        `Invalid credentials. ${remainingAttempts} attempts remaining.`,
        401,
        ErrorCodes.INVALID_CREDENTIALS
      );
    } else {
      throw new AppError(
        'Account locked due to too many failed attempts.',
        423,
        'ACCOUNT_LOCKED'
      );
    }
  }

  // Reset login attempts on successful login
  await user.resetLoginAttempts();

  // Check if MFA is enabled
  if (user.security.mfaEnabled) {
    // Return partial auth, require MFA
    const mfaToken = generateMFAToken(user._id);
    return {
      requiresMFA: true,
      mfaToken,
      message: 'MFA verification required'
    };
  }

  // Record login activity
  await user.recordLogin(ipAddress, userAgent);

  // Generate tokens
  const { accessToken, refreshToken } = await generateTokenPair(user, {
    ip: ipAddress,
    userAgent,
    deviceId
  });

  // Log successful login
  await AuditLog.logAction(
    'user_login',
    { 
      userId: user._id, 
      userType: user.userType,
      ipAddress,
      userAgent,
      isSystemAction: false 
    },
    { entityType: 'user', entityId: user._id.toString() },
    { description: `User logged in: ${user.username}` }
  ).catch(err => logger.warn('Failed to log login:', err.message));

  logger.info('User logged in', { userId: user._id, username: user.username });

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken,
    expiresIn: getTokenExpiry()
  };
};

/**
 * Verify MFA code
 */
const verifyMFA = async (mfaToken, code, context = {}) => {
  const { ipAddress, userAgent, deviceId } = context;

  try {
    const decoded = jwt.verify(mfaToken, process.env.JWT_SECRET);
    if (decoded.type !== 'mfa') {
      throw new Error('Invalid MFA token');
    }

    const user = await User.findById(decoded.userId).select('+security.mfaSecret');
    if (!user) {
      throw new AppError('User not found', 404, ErrorCodes.RESOURCE_NOT_FOUND);
    }

    // Verify TOTP code
    const speakeasy = require('speakeasy');
    const verified = speakeasy.totp.verify({
      secret: user.security.mfaSecret,
      encoding: 'base32',
      token: code,
      window: 1
    });

    if (!verified) {
      throw new AppError('Invalid MFA code', 401, 'INVALID_MFA_CODE');
    }

    // Record login
    await user.recordLogin(ipAddress, userAgent);

    // Generate full auth tokens
    const { accessToken, refreshToken } = await generateTokenPair(user, {
      ip: ipAddress,
      userAgent,
      deviceId
    });

    return {
      user: user.toJSON(),
      accessToken,
      refreshToken,
      expiresIn: getTokenExpiry()
    };
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      throw new AppError('MFA session expired. Please login again.', 401, 'MFA_SESSION_EXPIRED');
    }
    throw error;
  }
};

/**
 * Logout user and invalidate tokens
 */
const logoutUser = async (userId, accessToken, allDevices = false) => {
  try {
    // Blacklist current access token
    if (accessToken) {
      const decoded = jwt.decode(accessToken);
      if (decoded && decoded.exp) {
        const ttl = decoded.exp - Math.floor(Date.now() / 1000);
        if (ttl > 0) {
          await cache.set(`${TOKEN_BLACKLIST_PREFIX}${accessToken}`, true, ttl);
        }
      }
    }

    // If logging out from all devices, invalidate all refresh tokens
    if (allDevices) {
      await User.findByIdAndUpdate(userId, { $set: { refreshTokens: [] } });
    }

    logger.info('User logged out', { userId, allDevices });
    return { message: allDevices ? 'Logged out from all devices' : 'Logged out successfully' };
  } catch (error) {
    logger.error('Logout error:', error);
    throw error;
  }
};

/**
 * Refresh access token
 */
const refreshAccessToken = async (refreshToken, context = {}) => {
  try {
    const decoded = jwt.verify(
      refreshToken, 
      process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET
    );

    if (decoded.type !== 'refresh') {
      throw new AppError('Invalid token type', 401, ErrorCodes.INVALID_TOKEN);
    }

    // Check if refresh token is blacklisted
    const isBlacklisted = await cache.get(`${TOKEN_BLACKLIST_PREFIX}${refreshToken}`);
    if (isBlacklisted) {
      throw new AppError('Token has been revoked', 401, ErrorCodes.INVALID_TOKEN);
    }

    const user = await User.findOne({ 
      _id: decoded.userId,
      isActive: true,
      isDeleted: false
    });

    if (!user) {
      throw new AppError('User not found or inactive', 401, ErrorCodes.INVALID_TOKEN);
    }

    // Check if password was changed after token was issued
    if (user.changedPasswordAfter(decoded.iat)) {
      throw new AppError('Password changed. Please login again.', 401, ErrorCodes.TOKEN_EXPIRED);
    }

    // Generate new access token
    const accessToken = generateAccessToken(user);

    return { 
      accessToken,
      expiresIn: getTokenExpiry()
    };
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      throw new AppError('Invalid refresh token', 401, ErrorCodes.INVALID_TOKEN);
    }
    if (error.name === 'TokenExpiredError') {
      throw new AppError('Refresh token expired. Please login again.', 401, ErrorCodes.TOKEN_EXPIRED);
    }
    throw error;
  }
};

/**
 * Request password reset
 */
const requestPasswordReset = async (email) => {
  const user = await User.findOne({ 
    email: email.toLowerCase(),
    isActive: true,
    isDeleted: false
  });

  // Always return success to prevent email enumeration
  if (!user) {
    logger.info('Password reset requested for non-existent email', { email });
    return { message: 'If the email exists, a reset link has been sent.' };
  }

  // Generate reset token
  const resetToken = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });

  // TODO: Send email with reset token
  logger.info('Password reset requested', { userId: user._id, email });

  return { 
    message: 'If the email exists, a reset link has been sent.',
    // Only include token in development for testing
    ...(process.env.NODE_ENV === 'development' && { resetToken })
  };
};

/**
 * Reset password with token
 */
const resetPassword = async (token, newPassword) => {
  const hashedToken = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');

  const user = await User.findOne({
    'security.passwordResetToken': hashedToken,
    'security.passwordResetExpires': { $gt: Date.now() }
  });

  if (!user) {
    throw new AppError('Invalid or expired reset token', 400, 'INVALID_RESET_TOKEN');
  }

  // Validate new password
  validatePasswordStrength(newPassword);

  // Update password
  user.password = newPassword;
  user.security.passwordResetToken = undefined;
  user.security.passwordResetExpires = undefined;
  user.security.lastPasswordReset = Date.now();
  await user.save();

  // Invalidate all existing sessions
  user.refreshTokens = [];
  await user.save();

  logger.info('Password reset successful', { userId: user._id });

  return { message: 'Password reset successful. Please login with your new password.' };
};

/**
 * Change password (authenticated)
 */
const changePassword = async (userId, currentPassword, newPassword) => {
  const user = await User.findById(userId).select('+password');

  if (!user) {
    throw new AppError('User not found', 404, ErrorCodes.RESOURCE_NOT_FOUND);
  }

  // Verify current password
  const isValid = await user.comparePassword(currentPassword);
  if (!isValid) {
    throw new AppError('Current password is incorrect', 400, 'INVALID_PASSWORD');
  }

  // Validate new password
  validatePasswordStrength(newPassword);

  // Check password history (prevent reuse of last 5 passwords)
  if (user.security.passwordHistory?.length > 0) {
    const bcrypt = require('bcryptjs');
    for (const oldPassword of user.security.passwordHistory) {
      const isSame = await bcrypt.compare(newPassword, oldPassword.hash);
      if (isSame) {
        throw new AppError('Cannot reuse recent passwords', 400, 'PASSWORD_REUSED');
      }
    }
  }

  // Update password
  user.password = newPassword;
  await user.save();

  // Invalidate all refresh tokens except current
  // (Force re-login on other devices)
  user.refreshTokens = [];
  await user.save();

  logger.info('Password changed', { userId });

  return { message: 'Password changed successfully' };
};

/**
 * Verify email
 */
const verifyEmail = async (token) => {
  const hashedToken = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');

  const user = await User.findOne({
    'emailVerification.token': hashedToken,
    'emailVerification.tokenExpires': { $gt: Date.now() }
  });

  if (!user) {
    throw new AppError('Invalid or expired verification token', 400, 'INVALID_VERIFICATION_TOKEN');
  }

  user.emailVerification.isVerified = true;
  user.emailVerification.verifiedAt = Date.now();
  user.emailVerification.token = undefined;
  user.emailVerification.tokenExpires = undefined;
  await user.save();

  logger.info('Email verified', { userId: user._id });

  return { message: 'Email verified successfully' };
};

/**
 * Update user profile
 */
const updateUserProfile = async (userId, updates) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError('User not found', 404, ErrorCodes.RESOURCE_NOT_FOUND);
  }

  // Only allow updating specific fields
  const allowedUpdates = ['profile', 'preferences'];
  const updateKeys = Object.keys(updates);
  
  for (const key of updateKeys) {
    if (allowedUpdates.includes(key)) {
      if (key === 'profile') {
        user.profile = { ...user.profile.toObject(), ...updates.profile };
      } else if (key === 'preferences') {
        user.preferences = { ...user.preferences.toObject(), ...updates.preferences };
      }
    }
  }

  await user.save();
  logger.info('Profile updated', { userId });

  return user.toJSON();
};

// Helper Functions

/**
 * Validate password strength
 */
const validatePasswordStrength = (password) => {
  const minLength = 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);

  const errors = [];
  
  if (password.length < minLength) {
    errors.push(`Password must be at least ${minLength} characters`);
  }
  if (!hasUppercase) {
    errors.push('Password must contain at least one uppercase letter');
  }
  if (!hasLowercase) {
    errors.push('Password must contain at least one lowercase letter');
  }
  if (!hasNumber) {
    errors.push('Password must contain at least one number');
  }
  // Special char is optional but recommended
  // if (!hasSpecial) {
  //   errors.push('Password must contain at least one special character');
  // }

  if (errors.length > 0) {
    throw new AppError('Password does not meet requirements', 400, 'WEAK_PASSWORD', { errors });
  }
};

/**
 * Get default permissions for user type
 */
const getDefaultPermissions = (userType) => {
  const permissionsMap = {
    citizen: ['submit_reports'],
    journalist: ['submit_reports', 'access_analytics'],
    government: ['submit_reports', 'access_analytics', 'manage_reports'],
    reviewer: ['submit_reports', 'review_content', 'access_analytics'],
    admin: ['submit_reports', 'review_content', 'access_analytics', 'manage_users', 'manage_reports', 'admin_access']
  };

  return permissionsMap[userType] || ['submit_reports'];
};

/**
 * Generate access token
 */
const generateAccessToken = (user) => {
  return jwt.sign(
    { 
      userId: user._id,
      userType: user.userType,
      permissions: user.permissions,
      type: 'access'
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
  );
};

/**
 * Generate refresh token
 */
const generateRefreshToken = (user, context = {}) => {
  return jwt.sign(
    { 
      userId: user._id,
      type: 'refresh',
      device: context.deviceId
    },
    process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
  );
};

/**
 * Generate token pair
 */
const generateTokenPair = async (user, context = {}) => {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user, context);

  // Store refresh token reference for this device
  const tokenData = {
    token: crypto.createHash('sha256').update(refreshToken).digest('hex'),
    device: context.deviceId,
    browser: context.userAgent,
    ip: context.ip,
    createdAt: Date.now(),
    expiresAt: Date.now() + (7 * 24 * 60 * 60 * 1000), // 7 days
    lastUsed: Date.now()
  };

  // Limit stored refresh tokens (max 5 devices)
  if (user.refreshTokens?.length >= 5) {
    user.refreshTokens.shift();
  }
  
  user.refreshTokens = user.refreshTokens || [];
  user.refreshTokens.push(tokenData);
  await user.save();

  return { accessToken, refreshToken };
};

/**
 * Generate MFA token
 */
const generateMFAToken = (userId) => {
  return jwt.sign(
    { userId, type: 'mfa' },
    process.env.JWT_SECRET,
    { expiresIn: '5m' }
  );
};

/**
 * Get token expiry in seconds
 */
const getTokenExpiry = () => {
  const expiresIn = process.env.JWT_EXPIRES_IN || '15m';
  const match = expiresIn.match(/^(\d+)([smhd])$/);
  if (match) {
    const value = parseInt(match[1]);
    const unit = match[2];
    const multipliers = { s: 1, m: 60, h: 3600, d: 86400 };
    return value * multipliers[unit];
  }
  return 900; // Default 15 minutes
};

/**
 * Check if token is blacklisted
 */
const isTokenBlacklisted = async (token) => {
  const isBlacklisted = await cache.get(`${TOKEN_BLACKLIST_PREFIX}${token}`);
  return !!isBlacklisted;
};

module.exports = {
  registerUser,
  loginUser,
  logoutUser,
  verifyMFA,
  refreshAccessToken,
  requestPasswordReset,
  resetPassword,
  changePassword,
  verifyEmail,
  updateUserProfile,
  generateAccessToken,
  generateRefreshToken,
  isTokenBlacklisted,
  validatePasswordStrength
};
