const Report = require('../models/Report');
const Classification = require('../models/Classification');
const AuditLog = require('../models/AuditLog');
const { classifyContent } = require('../nlp/contentClassifier');
const { getUserByHandle, getUserTweets } = require('./twitterService');
const logger = require('../utils/logger');
const { getPaginationMeta } = require('../utils/helpers');

/**
 * Create a new report
 */
const createReport = async (reportData, userId) => {
  try {
    const { targetAccount, reportDetails, geolocation } = reportData;

    // Fetch Twitter account details
    const accountDetails = await getUserByHandle(targetAccount.twitterHandle);

    // Create report
    const report = new Report({
      reportedBy: userId,
      targetAccount: {
        ...targetAccount,
        accountDetails,
      },
      reportDetails,
      geolocation,
      status: 'submitted',
    });

    await report.save();

    // Log report submission
    await AuditLog.logAction(
      'report_submission',
      { userId, isSystemAction: false },
      { entityType: 'report', entityId: report._id.toString() },
      { 
        description: `New report submitted for account: ${targetAccount.twitterHandle}`,
        metadata: { category: reportDetails.category, urgency: reportDetails.urgencyLevel }
      }
    );

    // Trigger NLP analysis (async)
    processReportNLP(report._id).catch(err => 
      logger.error('Background NLP processing failed:', err)
    );

    logger.info(`New report created: ${report.reportId}`);

    return report;
  } catch (error) {
    logger.error('Report creation error:', error);
    throw error;
  }
};

/**
 * Process report with NLP analysis
 */
const processReportNLP = async (reportId) => {
  try {
    const report = await Report.findById(reportId);

    if (!report) {
      throw new Error('Report not found');
    }

    // Update processing stage
    report.processingStage.nlpAnalysis.status = 'processing';
    await report.save();

    // Fetch tweets from the account
    const tweets = await getUserTweets(
      report.targetAccount.accountDetails?.twitterUserId,
      5
    );

    // Analyze each tweet
    const classifications = [];

    for (const tweet of tweets) {
      const analysis = await classifyContent(tweet.content, {
        tweetId: tweet.tweetId,
        accountHandle: report.targetAccount.twitterHandle,
      });

      // Create classification record
      const classification = new Classification({
        relatedReport: report._id,
        contentAnalyzed: {
          type: 'tweet',
          tweetId: tweet.tweetId,
          content: tweet.content,
          metadata: {
            language: 'en', // Could be detected
            length: tweet.content.length,
          },
        },
        nlpAnalysis: {
          sentimentScore: analysis.scores.sentiment,
          confidenceLevel: analysis.scores.confidence,
          toxicityScore: analysis.scores.toxicity,
          misinformationScore: analysis.scores.misinformation,
          emotionalManipulationScore: analysis.scores.emotionalManipulation,
          detectedTopics: [],
          languagePatterns: analysis.analysis.languagePatterns,
          sourceCredibility: analysis.analysis.sourceCredibility,
        },
        automatedClassification: {
          primaryCategory: analysis.classification.primaryCategory,
          subCategories: analysis.classification.subCategories,
          riskLevel: analysis.classification.riskLevel,
          automatedConfidence: analysis.scores.confidence,
        },
        actionRecommendations: analysis.recommendations,
        processingMetadata: analysis.metadata,
      });

      await classification.save();
      classifications.push(classification);
    }

    // Update report status
    report.processingStage.nlpAnalysis.status = 'completed';
    report.processingStage.nlpAnalysis.completedAt = new Date();
    report.status = 'classified';

    // Determine if human review is needed
    const needsReview = classifications.some(c => 
      c.automatedClassification.riskLevel === 'high' || 
      c.automatedClassification.riskLevel === 'critical'
    );

    if (needsReview) {
      report.processingStage.humanReview.status = 'pending';
    } else {
      report.processingStage.humanReview.status = 'skipped';
    }

    await report.save();

    logger.info(`NLP processing completed for report: ${report.reportId}`);

    return { report, classifications };
  } catch (error) {
    logger.error('NLP processing error:', error);
    
    // Update report status to failed
    await Report.findByIdAndUpdate(reportId, {
      'processingStage.nlpAnalysis.status': 'failed',
    });

    throw error;
  }
};

/**
 * Get reports with filters and pagination
 */
const getReports = async (filters = {}, page = 1, limit = 10) => {
  try {
    const query = {};

    if (filters.status) {
      query.status = filters.status;
    }

    if (filters.category) {
      query['reportDetails.category'] = filters.category;
    }

    if (filters.reportedBy) {
      query.reportedBy = filters.reportedBy;
    }

    if (filters.state) {
      query['geolocation.state'] = filters.state;
    }

    if (filters.urgencyLevel) {
      query['reportDetails.urgencyLevel'] = filters.urgencyLevel;
    }

    const skip = (page - 1) * limit;

    const [reports, totalCount] = await Promise.all([
      Report.find(query)
        .populate('reportedBy', 'username email userType')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Report.countDocuments(query),
    ]);

    const pagination = getPaginationMeta(totalCount, page, limit);

    return {
      reports,
      pagination,
    };
  } catch (error) {
    logger.error('Get reports error:', error);
    throw error;
  }
};

/**
 * Get single report by ID
 */
const getReportById = async (reportId) => {
  try {
    const report = await Report.findById(reportId)
      .populate('reportedBy', 'username email userType')
      .populate('processingStage.humanReview.assignedReviewer', 'username email');

    if (!report) {
      throw new Error('Report not found');
    }

    // Get associated classifications
    const classifications = await Classification.find({ relatedReport: reportId });

    return {
      report,
      classifications,
    };
  } catch (error) {
    logger.error('Get report error:', error);
    throw error;
  }
};

/**
 * Update report status
 */
const updateReportStatus = async (reportId, status, userId) => {
  try {
    const report = await Report.findById(reportId);

    if (!report) {
      throw new Error('Report not found');
    }

    const oldStatus = report.status;
    report.status = status;
    await report.save();

    // Log status change
    await AuditLog.logAction(
      'status_change',
      { userId, isSystemAction: false },
      { entityType: 'report', entityId: reportId },
      { 
        description: `Report status changed from ${oldStatus} to ${status}`,
        previousState: { status: oldStatus },
        newState: { status },
      }
    );

    logger.info(`Report ${report.reportId} status updated to: ${status}`);

    return report;
  } catch (error) {
    logger.error('Update report status error:', error);
    throw error;
  }
};

/**
 * Get comments for a report
 */
const getReportComments = async (reportId) => {
  try {
    const report = await Report.findById(reportId)
      .populate('comments.user', 'username email userType');

    if (!report) {
      throw new Error('Report not found');
    }

    return report.comments || [];
  } catch (error) {
    logger.error('Get report comments error:', error);
    throw error;
  }
};

/**
 * Add comment to a report
 */
const addReportComment = async (reportId, userId, content) => {
  try {
    const report = await Report.findById(reportId);

    if (!report) {
      throw new Error('Report not found');
    }

    if (!report.comments) {
      report.comments = [];
    }

    report.comments.push({
      user: userId,
      content,
      createdAt: new Date(),
    });

    await report.save();

    // Log comment action
    await AuditLog.logAction(
      'add_comment',
      { userId, isSystemAction: false },
      { entityType: 'report', entityId: reportId },
      { description: `Added a comment on report ${report.reportId}` }
    );

    // Retrieve populated comment to return to client
    const updated = await Report.findById(reportId)
      .populate('comments.user', 'username email userType');

    return updated.comments[updated.comments.length - 1];
  } catch (error) {
    logger.error('Add report comment error:', error);
    throw error;
  }
};

module.exports = {
  createReport,
  processReportNLP,
  getReports,
  getReportById,
  updateReportStatus,
  getReportComments,
  addReportComment,
};
