const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { authenticate, authorize, checkPermission } = require('../middleware/auth');
const { reportLimiter } = require('../middleware/rateLimiter');
const { reportValidation, queryValidation, handleValidationErrors } = require('../utils/validators');

// All routes require authentication
router.use(authenticate);

// Get user's own reports
router.get('/my-reports', reportController.getMyReports);

// Create new report
router.post(
  '/',
  reportLimiter,
  checkPermission('submit_reports'),
  reportValidation.create,
  handleValidationErrors,
  reportController.createReport
);

// Get all reports (with filters)
router.get(
  '/',
  queryValidation.pagination,
  handleValidationErrors,
  reportController.getReports
);

// Get single report by ID
router.get('/:id', reportController.getReportById);

// Update report status (reviewers/government only)
router.patch(
  '/:id/status',
  authorize('reviewer', 'government'),
  reportValidation.update,
  handleValidationErrors,
  reportController.updateReportStatus
);

// Trigger manual NLP processing (admin only)
router.post(
  '/:id/process',
  authorize('government', 'reviewer'),
  reportController.processReportNLP
);

// Comments routes
router.get(
  '/:id/comments',
  authorize('reviewer', 'government'),
  reportController.getReportComments
);

router.post(
  '/:id/comments',
  authorize('reviewer', 'government'),
  reportController.addReportComment
);

module.exports = router;
