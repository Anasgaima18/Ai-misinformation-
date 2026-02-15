const { getHybridClassifier } = require('../nlp/hybridClassifier');
const { analyzeEmotions } = require('../nlp/sentimentAnalyzer');
const { calculateMisinformationScore } = require('../nlp/misinformationDetector');
const { asyncHandler } = require('../middleware/errorHandler');
const { formatResponse } = require('../utils/helpers');
const logger = require('../utils/logger');

/**
 * Analyze text using hybrid NLP classifier
 */
const analyzeText = asyncHandler(async (req, res) => {
  const { text, metadata } = req.body;

  if (!text || text.length < 10) {
    return res.status(400).json(
      formatResponse(false, null, 'Text must be at least 10 characters long')
    );
  }

  const startTime = Date.now();

  // Get hybrid classifier instance
  const classifier = await getHybridClassifier();

  // Perform comprehensive analysis
  const result = await classifier.analyzeContent(text, metadata);

  const processingTime = Date.now() - startTime;

  logger.info(`NLP analysis completed in ${processingTime}ms`, {
    category: result.classification.primaryCategory,
    risk: result.classification.riskLevel,
    confidence: result.classification.confidence,
  });

  res.json(
    formatResponse(true, {
      ...result,
      metadata: {
        ...result.metadata,
        processingTime,
        analyzedAt: new Date().toISOString(),
        userId: req.user?._id,
      },
    }, 'Text analysis completed successfully')
  );
});

/**
 * Quick sentiment analysis only
 */
const analyzeSentiment = asyncHandler(async (req, res) => {
  const { text } = req.body;

  if (!text) {
    return res.status(400).json(
      formatResponse(false, null, 'Text is required')
    );
  }

  const result = analyzeEmotions(text);

  res.json(
    formatResponse(true, result, 'Sentiment analysis completed')
  );
});

/**
 * Quick misinformation detection only
 */
const detectMisinformation = asyncHandler(async (req, res) => {
  const { text } = req.body;

  if (!text) {
    return res.status(400).json(
      formatResponse(false, null, 'Text is required')
    );
  }

  const result = calculateMisinformationScore(text);

  res.json(
    formatResponse(true, result, 'Misinformation analysis completed')
  );
});

/**
 * Batch analyze multiple texts
 */
const analyzeBatch = asyncHandler(async (req, res) => {
  const { texts } = req.body;

  if (!Array.isArray(texts) || texts.length === 0) {
    return res.status(400).json(
      formatResponse(false, null, 'Array of texts is required')
    );
  }

  if (texts.length > 50) {
    return res.status(400).json(
      formatResponse(false, null, 'Maximum 50 texts allowed per batch')
    );
  }

  const classifier = await getHybridClassifier();
  const results = [];

  for (const text of texts) {
    if (text && text.length >= 10) {
      const result = await classifier.analyzeContent(text);
      results.push({
        text: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
        analysis: result,
      });
    } else {
      results.push({
        text,
        error: 'Text too short (minimum 10 characters)',
      });
    }
  }

  res.json(
    formatResponse(true, {
      totalAnalyzed: results.length,
      results,
    }, 'Batch analysis completed')
  );
});

/**
 * Get NLP model status and capabilities
 */
const getModelStatus = asyncHandler(async (req, res) => {
  try {
    const classifier = await getHybridClassifier();

    res.json(
      formatResponse(true, {
        status: 'operational',
        initialized: classifier.initialized,
        models: {
          indicBert: {
            status: classifier.indicBert ? 'loaded' : 'not_loaded',
            description: 'Primary misinformation detection (Telugu/Hindi/English)',
          },
          hateSpeechDetector: {
            status: classifier.hateSpeechDetector ? 'loaded' : 'not_loaded',
            description: 'Hate speech and toxicity detection',
          },
          sentimentAnalyzer: {
            status: 'loaded',
            description: 'Sentiment and emotional analysis',
          },
        },
        capabilities: [
          'Misinformation detection',
          'Hate speech detection',
          'Sentiment analysis',
          'Emotional manipulation detection',
          'Source credibility assessment',
          'Regional language support (Telugu, Hindi)',
          'Ensemble scoring with multiple models',
        ],
        performance: {
          averageProcessingTime: '500-2000ms',
          maxBatchSize: 50,
        },
      }, 'NLP model status retrieved')
    );
  } catch (error) {
    logger.error('Error getting model status:', error);
    res.status(503).json(
      formatResponse(false, null, 'NLP models not initialized')
    );
  }
});

module.exports = {
  analyzeText,
  analyzeSentiment,
  detectMisinformation,
  analyzeBatch,
  getModelStatus,
};
