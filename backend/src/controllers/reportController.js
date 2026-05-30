const reportService = require('../services/reportService');
const { asyncHandler } = require('../middleware/errorHandler');
const { formatResponse } = require('../utils/helpers');

/**
 * Create new report
 */
const createReport = asyncHandler(async (req, res) => {
  const report = await reportService.createReport(req.body, req.user._id);

  res.status(201).json(
    formatResponse(true, report, 'Report submitted successfully')
  );
});

/**
 * Get all reports with filters
 */
const getReports = asyncHandler(async (req, res) => {
  const { status, category, state, urgencyLevel, page, limit } = req.query;

  const filters = {};
  if (status) filters.status = status;
  if (category) filters.category = category;
  if (state) filters.state = state;
  if (urgencyLevel) filters.urgencyLevel = urgencyLevel;

  // Users can only see their own reports unless they're reviewers/admin
  if (!['reviewer', 'government'].includes(req.user.userType)) {
    filters.reportedBy = req.user._id;
  }

  const result = await reportService.getReports(
    filters,
    parseInt(page) || 1,
    parseInt(limit) || 10
  );

  res.json(
    formatResponse(true, result.reports, 'Reports retrieved successfully', result.pagination)
  );
});

/**
 * Get single report by ID
 */
const getReportById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await reportService.getReportById(id);

  // Check if user has permission to view this report
  const canView = 
    result.report.reportedBy._id.toString() === req.user._id.toString() ||
    ['reviewer', 'government'].includes(req.user.userType);

  if (!canView) {
    return res.status(403).json(
      formatResponse(false, null, 'Access denied')
    );
  }

  res.json(
    formatResponse(true, result, 'Report retrieved successfully')
  );
});

/**
 * Update report status
 */
const updateReportStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const report = await reportService.updateReportStatus(id, status, req.user._id);

  res.json(
    formatResponse(true, report, 'Report status updated successfully')
  );
});

/**
 * Trigger manual NLP processing
 */
const processReportNLP = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Trigger async processing
  reportService.processReportNLP(id).catch(err => 
    console.error('Background NLP processing failed:', err)
  );

  res.json(
    formatResponse(true, null, 'NLP processing initiated')
  );
});

/**
 * Get user's own reports
 */
const getMyReports = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;

  const result = await reportService.getReports(
    { reportedBy: req.user._id },
    parseInt(page) || 1,
    parseInt(limit) || 10
  );

  res.json(
    formatResponse(true, result.reports, 'Your reports retrieved successfully', result.pagination)
  );
});

/**
 * Get comments for a report
 */
const getReportComments = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const comments = await reportService.getReportComments(id);
  res.json(formatResponse(true, comments, 'Comments retrieved successfully'));
});

/**
 * Add comment to a report
 */
const addReportComment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { content } = req.body;

  if (!content || !content.trim()) {
    return res.status(400).json(formatResponse(false, null, 'Comment content is required'));
  }

  const comment = await reportService.addReportComment(id, req.user._id, content.trim());
  res.status(201).json(formatResponse(true, comment, 'Comment added successfully'));
});

module.exports = {
  createReport,
  getReports,
  getReportById,
  updateReportStatus,
  processReportNLP,
  getMyReports,
  getReportComments,
  addReportComment,
};
