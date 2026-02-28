const express = require('express');
const router = express.Router();
const nlpController = require('../controllers/nlpController');
const { authenticate } = require('../middleware/auth');
const { nlpLimiter } = require('../middleware/rateLimiter');

// All NLP routes require authentication
router.use(authenticate);

// Apply NLP-specific rate limiting
router.use(nlpLimiter);

/**
 * @route   POST /api/nlp/analyze
 * @desc    Comprehensive text analysis using hybrid classifier
 * @access  Private
 */
router.post('/analyze', nlpController.analyzeText);

/**
 * @route   POST /api/nlp/sentiment
 * @desc    Quick sentiment analysis
 * @access  Private
 */
router.post('/sentiment', nlpController.analyzeSentiment);

/**
 * @route   POST /api/nlp/misinformation
 * @desc    Quick misinformation detection
 * @access  Private
 */
router.post('/misinformation', nlpController.detectMisinformation);

/**
 * @route   POST /api/nlp/batch
 * @desc    Batch analyze multiple texts
 * @access  Private
 */
router.post('/batch', nlpController.analyzeBatch);

/**
 * @route   GET /api/nlp/status
 * @desc    Get NLP model status and capabilities
 * @access  Private
 */
router.get('/status', nlpController.getModelStatus);

module.exports = router;
