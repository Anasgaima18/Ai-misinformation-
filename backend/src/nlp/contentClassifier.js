const { preprocessText, extractFeatures } = require('./textPreprocessor');
const { analyzeEmotions } = require('./sentimentAnalyzer');
const { calculateMisinformationScore, classifyContentType } = require('./misinformationDetector');
const { getHybridClassifier } = require('./hybridClassifier');
const { determineRiskLevel } = require('../utils/helpers');
const logger = require('../utils/logger');

/**
 * Comprehensive content classification using Hybrid NLP Pipeline
 * Primary: IndicBERT for misinformation + Twitter-RoBERTa for hate speech
 * Fallback: Rule-based systems
 */
const classifyContent = async (content, metadata = {}) => {
  try {
    const startTime = Date.now();

    // Try hybrid classifier first (IndicBERT + Twitter-RoBERTa)
    let hybridResult = null;
    try {
      const hybridClassifier = await getHybridClassifier();
      hybridResult = await hybridClassifier.analyzeContent(content, metadata);
      
      if (hybridResult.success) {
        logger.info('Using Hybrid NLP Pipeline (IndicBERT + RoBERTa)');
        return hybridResult;
      }
    } catch (error) {
      logger.warn('Hybrid classifier unavailable, falling back to rule-based:', error.message);
    }

    // Fallback to rule-based system
    logger.info('Using rule-based NLP pipeline');

    // Preprocess text
    const preprocessed = preprocessText(content, {
      removeStops: false,
      applyStemming: false,
      extractMetadata: true,
    });

    // Sentiment and emotion analysis
    const emotions = analyzeEmotions(content);

    // Misinformation detection
    const misinfoAnalysis = calculateMisinformationScore(content);

    // Extract features
    const features = extractFeatures(content);

    // Determine classification
    const classification = classifyContentType(
      content,
      misinfoAnalysis.misinformationScore,
      emotions.toxicity.score
    );

    // Calculate risk level
    const riskLevel = determineRiskLevel(
      misinfoAnalysis.misinformationScore,
      emotions.toxicity.score
    );

    // Determine if human review is needed
    const needsHumanReview = shouldRequireHumanReview(
      misinfoAnalysis.misinformationScore,
      emotions.toxicity.score,
      misinfoAnalysis.confidence
    );

    // Generate action recommendations
    const recommendations = generateRecommendations(
      classification.primaryCategory,
      riskLevel,
      misinfoAnalysis.misinformationScore,
      emotions.toxicity.score
    );

    const processingTime = Date.now() - startTime;

    return {
      success: true,
      classification: {
        primaryCategory: classification.primaryCategory,
        subCategories: classification.subCategories,
        riskLevel,
        needsHumanReview,
      },
      scores: {
        misinformation: misinfoAnalysis.misinformationScore,
        toxicity: emotions.toxicity.score,
        sentiment: emotions.sentiment.comparative,
        emotionalManipulation: emotions.emotionalManipulation.score,
        confidence: misinfoAnalysis.confidence,
      },
      analysis: {
        sentiment: emotions.sentiment,
        toxicity: emotions.toxicity,
        emotionalManipulation: emotions.emotionalManipulation,
        misinformationBreakdown: misinfoAnalysis.breakdown,
        languagePatterns: preprocessed.languagePatterns,
        sourceCredibility: misinfoAnalysis.breakdown.sourceCredibility,
      },
      features,
      recommendations,
      metadata: {
        processingTime,
        algorithmVersion: '1.0',
        modelUsed: 'rule-based-nlp',
      },
    };
  } catch (error) {
    logger.error('Content classification error:', error);
    return {
      success: false,
      error: error.message,
      classification: {
        primaryCategory: 'inconclusive',
        subCategories: [],
        riskLevel: 'medium',
        needsHumanReview: true,
      },
      scores: {
        misinformation: 0,
        toxicity: 0,
        sentiment: 0,
        emotionalManipulation: 0,
        confidence: 0,
      },
    };
  }
};

/**
 * Determine if content requires human review
 */
const shouldRequireHumanReview = (misinfoScore, toxicityScore, confidence) => {
  // High risk content always needs review
  if (misinfoScore > 0.8 || toxicityScore > 0.8) return true;

  // Low confidence results need review
  if (confidence < 0.6) return true;

  // Borderline scores need review
  if ((misinfoScore > 0.5 && misinfoScore < 0.7) || 
      (toxicityScore > 0.5 && toxicityScore < 0.7)) return true;

  return false;
};

/**
 * Generate action recommendations
 */
const generateRecommendations = (category, riskLevel, misinfoScore, toxicityScore) => {
  const recommendations = [];

  // Critical or high risk content
  if (riskLevel === 'critical' || riskLevel === 'high') {
    recommendations.push({
      action: 'flag_content',
      priority: 'urgent',
      reasoning: 'High misinformation or toxicity score detected',
    });

    if (misinfoScore > 0.8) {
      recommendations.push({
        action: 'fact_check_label',
        priority: 'high',
        reasoning: 'Content contains significant misinformation indicators',
      });
    }

    if (toxicityScore > 0.8) {
      recommendations.push({
        action: 'restrict_account',
        priority: 'high',
        reasoning: 'Content contains hate speech or highly toxic language',
      });
    }

    recommendations.push({
      action: 'escalate_to_authorities',
      priority: 'high',
      reasoning: 'Content may violate platform policies or laws',
    });
  }

  // Medium risk content
  if (riskLevel === 'medium') {
    recommendations.push({
      action: 'provide_context',
      priority: 'medium',
      reasoning: 'Content may benefit from additional context',
    });

    if (misinfoScore > 0.5) {
      recommendations.push({
        action: 'reduce_distribution',
        priority: 'medium',
        reasoning: 'Limit spread of potentially misleading content',
      });
    }
  }

  // Low risk content
  if (riskLevel === 'low' || riskLevel === 'very_low') {
    recommendations.push({
      action: 'no_action',
      priority: 'low',
      reasoning: 'Content appears legitimate with low risk indicators',
    });
  }

  return recommendations;
};

/**
 * Batch classify multiple contents
 */
const batchClassify = async (contents) => {
  const results = [];
  
  for (const content of contents) {
    const result = await classifyContent(content.text, content.metadata);
    results.push({
      id: content.id,
      ...result,
    });
  }

  return results;
};

module.exports = {
  classifyContent,
  shouldRequireHumanReview,
  generateRecommendations,
  batchClassify,
};
