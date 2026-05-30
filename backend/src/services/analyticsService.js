const Report = require('../models/Report');
const Classification = require('../models/Classification');
const User = require('../models/User');
const logger = require('../utils/logger');

/**
 * Get dashboard statistics
 */
const getDashboardStats = async (filters = {}, options = {}) => {
  try {
    const { userId, scopeToUser = false } = options;
    const dateFilter = filters.startDate && filters.endDate ? {
      createdAt: {
        $gte: new Date(filters.startDate),
        $lte: new Date(filters.endDate),
      },
    } : {};
    const scopedReportFilter = scopeToUser && userId
      ? { ...dateFilter, reportedBy: userId }
      : dateFilter;
    const scopedReportIds = scopeToUser
      ? await Report.find(scopedReportFilter).distinct('_id')
      : [];

    const [
      totalReports,
      totalClassifications,
      totalUsers,
      reportsByStatus,
      reportsByCategory,
      classificationsByRisk,
      recentReports,
    ] = await Promise.all([
      Report.countDocuments(scopedReportFilter),
      scopeToUser
        ? Classification.countDocuments({ relatedReport: { $in: scopedReportIds } })
        : Classification.countDocuments(dateFilter),
      scopeToUser ? 1 : User.countDocuments({ isActive: true }),
      Report.aggregate([
        { $match: scopedReportFilter },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Report.aggregate([
        { $match: scopedReportFilter },
        { $group: { _id: '$reportDetails.category', count: { $sum: 1 } } },
      ]),
      scopeToUser
        ? Promise.resolve([])
        : Classification.aggregate([
          { $match: dateFilter },
          { $group: { _id: '$automatedClassification.riskLevel', count: { $sum: 1 } } },
        ]),
      Report.find(scopedReportFilter)
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('reportedBy', 'username userType'),
    ]);

    // Calculate average processing time
    const processingTimes = scopeToUser
      ? [{ avgTime: 0 }]
      : await Classification.aggregate([
        { $match: dateFilter },
        { $group: { _id: null, avgTime: { $avg: '$processingMetadata.processingTime' } } },
      ]);

    return {
      overview: {
        totalReports,
        totalClassifications,
        totalUsers,
        averageProcessingTime: processingTimes[0]?.avgTime || 0,
      },
      reportsByStatus: formatAggregationResult(reportsByStatus),
      reportsByCategory: formatAggregationResult(reportsByCategory),
      classificationsByRisk: formatAggregationResult(classificationsByRisk),
      recentReports,
    };
  } catch (error) {
    logger.error('Get dashboard stats error:', error);
    throw error;
  }
};

/**
 * Get report trends over time
 */
const getReportTrends = async (period = '7days') => {
  try {
    const periodDays = {
      '7days': 7,
      '30days': 30,
      '90days': 90,
      '1year': 365,
    }[period] || 7;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - periodDays);

    const trends = await Report.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          count: { $sum: 1 },
          categories: { $push: '$reportDetails.category' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return trends.map(day => ({
      date: day._id,
      count: day.count,
      categories: countOccurrences(day.categories),
    }));
  } catch (error) {
    logger.error('Get report trends error:', error);
    throw error;
  }
};

/**
 * Get classification accuracy metrics
 */
const getClassificationMetrics = async () => {
  try {
    const [
      totalClassifications,
      reviewedClassifications,
      confirmedClassifications,
      overriddenClassifications,
      avgConfidence,
    ] = await Promise.all([
      Classification.countDocuments(),
      Classification.countDocuments({ 'humanReview.reviewDecision': { $exists: true } }),
      Classification.countDocuments({ 'humanReview.reviewDecision': 'confirm_automated' }),
      Classification.countDocuments({ 'humanReview.reviewDecision': 'override_classification' }),
      Classification.aggregate([
        { $group: { _id: null, avgConfidence: { $avg: '$automatedClassification.automatedConfidence' } } },
      ]),
    ]);

    const accuracyRate = reviewedClassifications > 0
      ? (confirmedClassifications / reviewedClassifications) * 100
      : 0;

    return {
      totalClassifications,
      reviewedClassifications,
      confirmedClassifications,
      overriddenClassifications,
      accuracyRate: accuracyRate.toFixed(2),
      avgConfidence: avgConfidence[0]?.avgConfidence || 0,
    };
  } catch (error) {
    logger.error('Get classification metrics error:', error);
    throw error;
  }
};

/**
 * Get geographic distribution of reports
 */
const getGeographicDistribution = async () => {
  try {
    const distribution = await Report.aggregate([
      {
        $match: {
          'geolocation.state': { $exists: true },
        },
      },
      {
        $group: {
          _id: '$geolocation.state',
          count: { $sum: 1 },
          cities: { $push: '$geolocation.city' },
        },
      },
    ]);

    return distribution.map(state => ({
      state: state._id,
      count: state.count,
      topCities: getTopItems(state.cities, 5),
    }));
  } catch (error) {
    logger.error('Get geographic distribution error:', error);
    throw error;
  }
};

/**
 * Get top reported accounts
 */
const getTopReportedAccounts = async (limit = 10) => {
  try {
    const topAccounts = await Report.aggregate([
      {
        $group: {
          _id: '$targetAccount.twitterHandle',
          reportCount: { $sum: 1 },
          categories: { $push: '$reportDetails.category' },
          latestReport: { $max: '$createdAt' },
        },
      },
      { $sort: { reportCount: -1 } },
      { $limit: limit },
    ]);

    return topAccounts.map(account => ({
      twitterHandle: account._id,
      reportCount: account.reportCount,
      topCategories: getTopItems(account.categories, 3),
      latestReport: account.latestReport,
    }));
  } catch (error) {
    logger.error('Get top reported accounts error:', error);
    throw error;
  }
};

/**
 * Helper: Format aggregation results
 */
const formatAggregationResult = (data) => {
  const result = {};
  data.forEach(item => {
    result[item._id] = item.count;
  });
  return result;
};

/**
 * Helper: Count occurrences in array
 */
const countOccurrences = (arr) => {
  return arr.reduce((acc, val) => {
    acc[val] = (acc[val] || 0) + 1;
    return acc;
  }, {});
};

/**
 * Helper: Get top N items from array
 */
const getTopItems = (arr, n) => {
  const counts = countOccurrences(arr.filter(Boolean));
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([item, count]) => ({ item, count }));
};

module.exports = {
  getDashboardStats,
  getReportTrends,
  getClassificationMetrics,
  getGeographicDistribution,
  getTopReportedAccounts,
};
