const { body, param, query, validationResult } = require('express-validator');

// Validation error handler middleware
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      success: false,
      errors: errors.array().map(err => ({
        field: err.param,
        message: err.msg
      }))
    });
  }
  next();
};

// User validation rules
const userValidation = {
  register: [
    body('username')
      .trim()
      .isLength({ min: 3, max: 50 })
      .withMessage('Username must be between 3 and 50 characters')
      .matches(/^[a-zA-Z0-9_]+$/)
      .withMessage('Username can only contain letters, numbers, and underscores'),
    body('email')
      .trim()
      .isEmail()
      .normalizeEmail()
      .withMessage('Please provide a valid email address'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long'),
    body('userType')
      .isIn(['citizen', 'journalist', 'government', 'reviewer'])
      .withMessage('Invalid user type'),
    body('profile.firstName')
      .optional()
      .trim()
      .isLength({ min: 1, max: 50 })
      .withMessage('First name must be between 1 and 50 characters'),
    body('profile.lastName')
      .optional()
      .trim()
      .isLength({ min: 1, max: 50 })
      .withMessage('Last name must be between 1 and 50 characters'),
  ],
  login: [
    body('email')
      .trim()
      .isEmail()
      .normalizeEmail()
      .withMessage('Please provide a valid email address'),
    body('password')
      .notEmpty()
      .withMessage('Password is required'),
  ],
};

// Report validation rules
const reportValidation = {
  create: [
    body('targetAccount.twitterHandle')
      .trim()
      .notEmpty()
      .withMessage('Twitter handle is required')
      .matches(/^@?[a-zA-Z0-9_]{1,15}$/)
      .withMessage('Invalid Twitter handle format'),
    body('reportDetails.category')
      .isIn(['misinformation', 'fake_news', 'hate_speech', 'manipulation', 'spam', 'impersonation', 'other'])
      .withMessage('Invalid report category'),
    body('reportDetails.description')
      .trim()
      .isLength({ min: 10, max: 1000 })
      .withMessage('Description must be between 10 and 1000 characters'),
    body('reportDetails.urgencyLevel')
      .optional()
      .isIn(['low', 'medium', 'high', 'critical'])
      .withMessage('Invalid urgency level'),
    body('geolocation.state')
      .optional()
      .isIn(['Telangana', 'Andhra Pradesh'])
      .withMessage('State must be either Telangana or Andhra Pradesh'),
  ],
  update: [
    param('id')
      .isMongoId()
      .withMessage('Invalid report ID'),
    body('status')
      .optional()
      .isIn(['submitted', 'under_review', 'classified', 'verified', 'dismissed', 'escalated'])
      .withMessage('Invalid status'),
  ],
};

// Classification validation rules
const classificationValidation = {
  review: [
    param('id')
      .isMongoId()
      .withMessage('Invalid classification ID'),
    body('humanReview.reviewDecision')
      .isIn(['confirm_automated', 'override_classification', 'needs_escalation', 'insufficient_evidence'])
      .withMessage('Invalid review decision'),
    body('humanReview.reviewNotes')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Review notes must not exceed 1000 characters'),
  ],
};

// Query parameter validation
const queryValidation = {
  pagination: [
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100'),
  ],
  dateRange: [
    query('startDate')
      .optional()
      .isISO8601()
      .withMessage('Start date must be a valid ISO 8601 date'),
    query('endDate')
      .optional()
      .isISO8601()
      .withMessage('End date must be a valid ISO 8601 date'),
  ],
};

module.exports = {
  handleValidationErrors,
  userValidation,
  reportValidation,
  classificationValidation,
  queryValidation,
};
