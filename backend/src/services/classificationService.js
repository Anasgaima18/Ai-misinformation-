const Classification = require('../models/Classification');
const Report = require('../models/Report');
const AuditLog = require('../models/AuditLog');
const logger = require('../utils/logger');
const { getPaginationMeta } = require('../utils/helpers');

/**
 * Get classifications with filters
 */
const getClassifications = async (filters = {}, page = 1, limit = 10) => {
  try {
    const query = {};

    if (filters.primaryCategory) {
      query['automatedClassification.primaryCategory'] = filters.primaryCategory;
    }

    if (filters.riskLevel) {
      query['automatedClassification.riskLevel'] = filters.riskLevel;
    }

    if (filters.needsReview) {
      query['humanReview.reviewDecision'] = { $exists: false };
      query['automatedClassification.riskLevel'] = { $in: ['high', 'critical'] };
    }

    const skip = (page - 1) * limit;

    const [classifications, totalCount] = await Promise.all([
      Classification.find(query)
        .populate('relatedReport', 'reportId targetAccount status')
        .populate('humanReview.reviewedBy', 'username email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Classification.countDocuments(query),
    ]);

    const pagination = getPaginationMeta(totalCount, page, limit);

    return {
      classifications,
      pagination,
    };
  } catch (error) {
    logger.error('Get classifications error:', error);
    throw error;
  }
};

/**
 * Get classification by ID
 */
const getClassificationById = async (classificationId) => {
  try {
    const classification = await Classification.findById(classificationId)
      .populate('relatedReport')
      .populate('humanReview.reviewedBy', 'username email userType');

    if (!classification) {
      throw new Error('Classification not found');
    }

    return classification;
  } catch (error) {
    logger.error('Get classification error:', error);
    throw error;
  }
};

/**
 * Submit human review for classification
 */
const submitHumanReview = async (classificationId, reviewData, reviewerId) => {
  try {
    const classification = await Classification.findById(classificationId);

    if (!classification) {
      throw new Error('Classification not found');
    }

    const startTime = classification.humanReview?.startedAt || new Date();
    const endTime = new Date();
    const timeSpentMinutes = Math.round((endTime - startTime) / (1000 * 60));

    // Update human review
    classification.humanReview = {
      reviewedBy: reviewerId,
      reviewDecision: reviewData.reviewDecision,
      finalClassification: reviewData.finalClassification || {
        category: classification.automatedClassification.primaryCategory,
        riskLevel: classification.automatedClassification.riskLevel,
        reasoning: reviewData.reasoning,
      },
      reviewNotes: reviewData.reviewNotes,
      reviewedAt: endTime,
      timeSpentMinutes,
    };

    await classification.save();

    // Update related report
    const report = await Report.findById(classification.relatedReport);
    if (report) {
      report.processingStage.humanReview.status = 'completed';
      report.processingStage.humanReview.completedAt = endTime;
      report.status = 'verified';
      await report.save();
    }

    // Log review
    await AuditLog.logAction(
      'classification_reviewed',
      { userId: reviewerId, isSystemAction: false },
      { entityType: 'classification', entityId: classificationId },
      { 
        description: `Classification reviewed with decision: ${reviewData.reviewDecision}`,
        metadata: { decision: reviewData.reviewDecision, timeSpent: timeSpentMinutes }
      }
    );

    logger.info(`Classification ${classification.classificationId} reviewed by user ${reviewerId}`);

    return classification;
  } catch (error) {
    logger.error('Submit human review error:', error);
    throw error;
  }
};

/**
 * Assign reviewer to classification
 */
const assignReviewer = async (classificationId, reviewerId) => {
  try {
    const classification = await Classification.findById(classificationId);

    if (!classification) {
      throw new Error('Classification not found');
    }

    const report = await Report.findById(classification.relatedReport);

    if (report) {
      report.processingStage.humanReview.assignedReviewer = reviewerId;
      report.processingStage.humanReview.status = 'in_progress';
      report.processingStage.humanReview.startedAt = new Date();
      await report.save();
    }

    // Track start time for the reviewer
    if (!classification.humanReview) {
      classification.humanReview = {};
    }
    classification.humanReview.startedAt = new Date();
    await classification.save();

    // Log assignment
    await AuditLog.logAction(
      'reviewer_assigned',
      { userId: reviewerId, isSystemAction: false },
      { entityType: 'classification', entityId: classificationId },
      { description: `Reviewer assigned to classification` }
    );

    logger.info(`Reviewer ${reviewerId} assigned to classification ${classificationId}`);

    return classification;
  } catch (error) {
    logger.error('Assign reviewer error:', error);
    throw error;
  }
};

/**
 * Get classifications pending review
 */
const getPendingReviews = async (page = 1, limit = 10) => {
  try {
    const query = {
      $or: [
        { 'automatedClassification.riskLevel': 'critical' },
        { 'automatedClassification.riskLevel': 'high' },
        { 'automatedClassification.automatedConfidence': { $lt: 0.6 } },
      ],
      'humanReview.reviewDecision': { $exists: false },
    };

    const skip = (page - 1) * limit;

    const [classifications, totalCount] = await Promise.all([
      Classification.find(query)
        .populate('relatedReport', 'reportId targetAccount reportDetails')
        .sort({ 'processingMetadata.processedAt': 1 }) // Oldest first
        .skip(skip)
        .limit(limit),
      Classification.countDocuments(query),
    ]);

    const pagination = getPaginationMeta(totalCount, page, limit);

    return {
      classifications,
      pagination,
    };
  } catch (error) {
    logger.error('Get pending reviews error:', error);
    throw error;
  }
};

module.exports = {
  getClassifications,
  getClassificationById,
  submitHumanReview,
  assignReviewer,
  getPendingReviews,
};
