const analyticsService = require('../services/analyticsService');
const { asyncHandler } = require('../middleware/errorHandler');
const { formatResponse } = require('../utils/helpers');

/**
 * Get dashboard statistics
 */
const getDashboardStats = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;

  const filters = {};
  if (startDate) filters.startDate = startDate;
  if (endDate) filters.endDate = endDate;

  const hasAnalyticsAccess = req.user.permissions?.includes('access_analytics');
  const stats = await analyticsService.getDashboardStats(filters, {
    userId: req.user._id,
    scopeToUser: !hasAnalyticsAccess,
  });

  res.json(
    formatResponse(true, stats, 'Dashboard statistics retrieved successfully')
  );
});

/**
 * Get report trends
 */
const getReportTrends = asyncHandler(async (req, res) => {
  const { period } = req.query;

  const trends = await analyticsService.getReportTrends(period || '7days');

  res.json(
    formatResponse(true, trends, 'Report trends retrieved successfully')
  );
});

/**
 * Get classification metrics
 */
const getClassificationMetrics = asyncHandler(async (req, res) => {
  const metrics = await analyticsService.getClassificationMetrics();

  res.json(
    formatResponse(true, metrics, 'Classification metrics retrieved successfully')
  );
});

/**
 * Get geographic distribution
 */
const getGeographicDistribution = asyncHandler(async (req, res) => {
  const distribution = await analyticsService.getGeographicDistribution();

  res.json(
    formatResponse(true, distribution, 'Geographic distribution retrieved successfully')
  );
});

/**
 * Get top reported accounts
 */
const getTopReportedAccounts = asyncHandler(async (req, res) => {
  const { limit } = req.query;

  const accounts = await analyticsService.getTopReportedAccounts(
    parseInt(limit) || 10
  );

  res.json(
    formatResponse(true, accounts, 'Top reported accounts retrieved successfully')
  );
});

module.exports = {
  getDashboardStats,
  getReportTrends,
  getClassificationMetrics,
  getGeographicDistribution,
  getTopReportedAccounts,
};
