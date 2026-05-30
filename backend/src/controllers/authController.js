const authService = require('../services/authService');
const { asyncHandler, AppError, ErrorCodes } = require('../middleware/errorHandler');
const { formatResponse } = require('../utils/helpers');
const logger = require('../utils/logger');

/**
 * Register new user
 * POST /api/auth/register
 */
const register = asyncHandler(async (req, res) => {
  const metadata = {
    source: req.headers['x-client-source'] || 'web',
    referrer: req.headers.referer,
    campaign: req.query.utm_campaign
  };

  const result = await authService.registerUser(req.body, metadata);

  // Set refresh token as HTTP-only cookie
  if (result.refreshToken) {
    setRefreshTokenCookie(res, result.refreshToken);
  }

  res.status(201).json(
    formatResponse(true, {
      user: result.user,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      expiresIn: result.expiresIn || 900
    }, 'Registration successful. Please verify your email.')
  );
});

/**
 * Login user
 * POST /api/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError('Email and password are required', 400, ErrorCodes.INVALID_INPUT);
  }

  const context = {
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
    deviceId: req.headers['x-device-id']
  };

  const result = await authService.loginUser(email, password, context);

  // Handle MFA requirement
  if (result.requiresMFA) {
    return res.json(
      formatResponse(true, {
        requiresMFA: true,
        mfaToken: result.mfaToken
      }, 'MFA verification required')
    );
  }

  // Set refresh token as HTTP-only cookie
  if (result.refreshToken) {
    setRefreshTokenCookie(res, result.refreshToken);
  }

  res.json(
    formatResponse(true, {
      user: result.user,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      expiresIn: result.expiresIn
    }, 'Login successful')
  );
});

/**
 * Verify MFA code
 * POST /api/auth/verify-mfa
 */
const verifyMFA = asyncHandler(async (req, res) => {
  const { mfaToken, code } = req.body;

  if (!mfaToken || !code) {
    throw new AppError('MFA token and code are required', 400, ErrorCodes.INVALID_INPUT);
  }

  const context = {
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
    deviceId: req.headers['x-device-id']
  };

  const result = await authService.verifyMFA(mfaToken, code, context);

  // Set refresh token as HTTP-only cookie
  if (result.refreshToken) {
    setRefreshTokenCookie(res, result.refreshToken);
  }

  res.json(
    formatResponse(true, {
      user: result.user,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      expiresIn: result.expiresIn
    }, 'MFA verification successful')
  );
});

/**
 * Get current user profile
 * GET /api/auth/profile
 */
const getProfile = asyncHandler(async (req, res) => {
  res.json(
    formatResponse(true, req.user, 'Profile retrieved successfully')
  );
});

/**
 * Update user profile
 * PATCH /api/auth/profile
 */
const updateProfile = asyncHandler(async (req, res) => {
  const updatedUser = await authService.updateUserProfile(req.user._id, req.body);

  res.json(
    formatResponse(true, updatedUser, 'Profile updated successfully')
  );
});

/**
 * Change password
 * POST /api/auth/change-password
 */
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    throw new AppError('Current and new password are required', 400, ErrorCodes.INVALID_INPUT);
  }

  const result = await authService.changePassword(
    req.user._id,
    currentPassword,
    newPassword
  );

  res.json(
    formatResponse(true, result, 'Password changed successfully')
  );
});

/**
 * Request password reset
 * POST /api/auth/forgot-password
 */
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email) {
    throw new AppError('Email is required', 400, ErrorCodes.INVALID_INPUT);
  }

  const result = await authService.requestPasswordReset(email);

  res.json(
    formatResponse(true, result, 'Password reset instructions sent')
  );
});

/**
 * Reset password with token
 * POST /api/auth/reset-password
 */
const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;

  if (!token || !password) {
    throw new AppError('Token and new password are required', 400, ErrorCodes.INVALID_INPUT);
  }

  const result = await authService.resetPassword(token, password);

  res.json(
    formatResponse(true, result, 'Password reset successful')
  );
});

/**
 * Verify email
 * GET /api/auth/verify-email/:token
 */
const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.params;

  if (!token) {
    throw new AppError('Verification token is required', 400, ErrorCodes.INVALID_INPUT);
  }

  const result = await authService.verifyEmail(token);

  res.json(
    formatResponse(true, result, 'Email verified successfully')
  );
});

/**
 * Refresh access token
 * POST /api/auth/refresh
 */
const refreshToken = asyncHandler(async (req, res) => {
  // Get refresh token from cookie or body
  const token = req.cookies?.refreshToken || req.body.refreshToken;

  if (!token) {
    throw new AppError('Refresh token is required', 400, ErrorCodes.INVALID_INPUT);
  }

  const context = {
    ipAddress: req.ip,
    userAgent: req.get('user-agent')
  };

  const result = await authService.refreshAccessToken(token, context);

  if (result.refreshToken) {
    setRefreshTokenCookie(res, result.refreshToken);
  }

  res.json(
    formatResponse(true, {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      expiresIn: result.expiresIn
    }, 'Token refreshed successfully')
  );
});

/**
 * Logout user
 * POST /api/auth/logout
 */
const logout = asyncHandler(async (req, res) => {
  const accessToken = req.headers.authorization?.replace('Bearer ', '');
  const allDevices = req.body.allDevices === true;

  await authService.logoutUser(req.user?._id, accessToken, allDevices);

  // Clear refresh token cookie
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict'
  });

  res.json(
    formatResponse(true, null, allDevices ? 'Logged out from all devices' : 'Logged out successfully')
  );
});

/**
 * Get active sessions
 * GET /api/auth/sessions
 */
const getSessions = asyncHandler(async (req, res) => {
  const User = require('../models/User');
  const user = await User.findById(req.user._id).select('refreshTokens');

  const sessions = user.refreshTokens?.map(token => ({
    device: token.device,
    browser: token.browser,
    ip: token.ip,
    createdAt: token.createdAt,
    lastUsed: token.lastUsed,
    isCurrent: false // Would need to compare with current token
  })) || [];

  res.json(
    formatResponse(true, { sessions }, 'Sessions retrieved successfully')
  );
});

/**
 * Revoke specific session
 * DELETE /api/auth/sessions/:sessionId
 */
const revokeSession = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  const User = require('../models/User');

  await User.findByIdAndUpdate(req.user._id, {
    $pull: { refreshTokens: { _id: sessionId } }
  });

  res.json(
    formatResponse(true, null, 'Session revoked successfully')
  );
});

// Helper function to set refresh token cookie
const setRefreshTokenCookie = (res, token) => {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  });
};

module.exports = {
  register,
  login,
  verifyMFA,
  getProfile,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
  verifyEmail,
  refreshToken,
  logout,
  getSessions,
  revokeSession,
};
