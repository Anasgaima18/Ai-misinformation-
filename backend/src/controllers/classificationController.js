const classificationService = require('../services/classificationService');
const { asyncHandler } = require('../middleware/errorHandler');
const { formatResponse } = require('../utils/helpers');

/**
 * Get all classifications with filters
 */
const getClassifications = asyncHandler(async (req, res) => {
  const { primaryCategory, riskLevel, needsReview, page, limit } = req.query;

  const filters = {};
  if (primaryCategory) filters.primaryCategory = primaryCategory;
  if (riskLevel) filters.riskLevel = riskLevel;
  if (needsReview === 'true') filters.needsReview = true;

  const result = await classificationService.getClassifications(
    filters,
    parseInt(page) || 1,
    parseInt(limit) || 10
  );

  res.json(
    formatResponse(true, result.classifications, 'Classifications retrieved successfully', result.pagination)
  );
});

/**
 * Get single classification by ID
 */
const getClassificationById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const classification = await classificationService.getClassificationById(id);

  res.json(
    formatResponse(true, classification, 'Classification retrieved successfully')
  );
});

/**
 * Submit human review for classification
 */
const submitReview = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const classification = await classificationService.submitHumanReview(
    id,
    req.body,
    req.user._id
  );

  res.json(
    formatResponse(true, classification, 'Review submitted successfully')
  );
});

/**
 * Assign reviewer to classification
 */
const assignReviewer = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reviewerId } = req.body;

  const classification = await classificationService.assignReviewer(
    id,
    reviewerId || req.user._id
  );

  res.json(
    formatResponse(true, classification, 'Reviewer assigned successfully')
  );
});

/**
 * Get classifications pending review
 */
const getPendingReviews = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;

  const result = await classificationService.getPendingReviews(
    parseInt(page) || 1,
    parseInt(limit) || 10
  );

  res.json(
    formatResponse(true, result.classifications, 'Pending reviews retrieved successfully', result.pagination)
  );
});

/**
 * Get reviewer's assigned classifications
 */
const getMyAssignedReviews = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;

  // This would filter by assigned reviewer
  const filters = {
    assignedReviewer: req.user._id,
  };

  const result = await classificationService.getClassifications(
    filters,
    parseInt(page) || 1,
    parseInt(limit) || 10
  );

  res.json(
    formatResponse(true, result.classifications, 'Assigned reviews retrieved successfully', result.pagination)
  );
});

module.exports = {
  getClassifications,
  getClassificationById,
  submitReview,
  assignReviewer,
  getPendingReviews,
  getMyAssignedReviews,
};
