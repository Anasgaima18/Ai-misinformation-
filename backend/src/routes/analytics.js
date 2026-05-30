const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { authenticate, checkPermission } = require('../middleware/auth');
const { queryValidation, handleValidationErrors } = require('../utils/validators');

router.use(authenticate);

// Dashboard is available to all authenticated users (scoped when analytics access is missing)
router.get(
  '/dashboard',
  queryValidation.dateRange,
  handleValidationErrors,
  analyticsController.getDashboardStats
);

router.use(checkPermission('access_analytics'));

// Get report trends over time
router.get('/trends', analyticsController.getReportTrends);

// Get classification accuracy metrics
router.get('/metrics', analyticsController.getClassificationMetrics);

// Get geographic distribution of reports
router.get('/geographic', analyticsController.getGeographicDistribution);
router.get('/geography', analyticsController.getGeographicDistribution);

// Get top reported accounts
router.get('/top-accounts', analyticsController.getTopReportedAccounts);

module.exports = router;
