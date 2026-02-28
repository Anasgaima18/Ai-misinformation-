const express = require('express');
const router = express.Router();
const classificationController = require('../controllers/classificationController');
const { authenticate, authorize, checkPermission } = require('../middleware/auth');
const { classificationValidation, queryValidation, handleValidationErrors } = require('../utils/validators');

// All routes require authentication
router.use(authenticate);

// Get pending reviews
router.get('/pending', checkPermission('review_content'), classificationController.getPendingReviews);

// Get reviewer's assigned reviews
router.get('/my-assignments', checkPermission('review_content'), classificationController.getMyAssignedReviews);

// Get all classifications (with filters)
router.get(
  '/',
  queryValidation.pagination,
  handleValidationErrors,
  classificationController.getClassifications
);

// Get single classification by ID
router.get('/:id', classificationController.getClassificationById);

// Submit human review (reviewers only)
router.post(
  '/:id/review',
  checkPermission('review_content'),
  classificationValidation.review,
  handleValidationErrors,
  classificationController.submitReview
);

// Assign reviewer to classification (reviewers/admin only)
router.post(
  '/:id/assign',
  authorize('reviewer', 'government'),
  classificationController.assignReviewer
);

module.exports = router;
