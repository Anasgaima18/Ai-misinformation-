const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { authenticate, checkPermission } = require('../middleware/auth');
const { queryValidation, handleValidationErrors } = require('../utils/validators');

// All routes require authentication and analytics access
router.use(authenticate);
router.use(checkPermission('access_analytics'));

// Get dashboard statistics
router.get(
  '/dashboard',
  queryValidation.dateRange,
  handleValidationErrors,
  analyticsController.getDashboardStats
);

// Get report trends over time
router.get('/trends', analyticsController.getReportTrends);

// Get classification accuracy metrics
router.get('/metrics', analyticsController.getClassificationMetrics);

// Get geographic distribution of reports
router.get('/geographic', analyticsController.getGeographicDistribution);

// Get top reported accounts
router.get('/top-accounts', analyticsController.getTopReportedAccounts);

module.exports = router;
