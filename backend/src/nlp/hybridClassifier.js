const { getIndicBertClassifier } = require('./indicBertClassifier');
const { getHateSpeechDetector } = require('./hateSpeechDetector');
const { analyzeEmotions } = require('./sentimentAnalyzer');
const { calculateMisinformationScore } = require('./misinformationDetector');
const { determineRiskLevel } = require('../utils/helpers');
const logger = require('../utils/logger');

/**
 * Hybrid NLP Classifier combining multiple specialized models
 * Architecture: IndicBERT + Twitter-RoBERTa + Rule-based systems
 */
class HybridClassifier {
  constructor() {
    this.indicBert = null;
    this.hateSpeechDetector = null;
    this.initialized = false;
  }

  async initialize() {
    if (this.initialized) return;

    try {
      logger.info('Initializing Hybrid NLP Classifier...');

      [this.indicBert, this.hateSpeechDetector] = await Promise.all([
        getIndicBertClassifier(),
        getHateSpeechDetector(),
      ]);

      this.initialized = true;
      logger.info('Hybrid classifier initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize hybrid classifier:', error);
      throw error;
    }
  }

  /**
   * Comprehensive content analysis using hybrid pipeline
   */
  async analyzeContent(text, metadata = {}) {
    if (!this.initialized) {
      await this.initialize();
    }

    const startTime = Date.now();

    try {
      // Run all models in parallel for efficiency
      const [
        indicBertResult,
        hateSpeechResult,
        emotionResult,
        ruleBased,
        regionalFeatures,
      ] = await Promise.all([
        this.indicBert.classifyMisinformation(text),
        this.hateSpeechDetector.detectHateSpeech(text),
        analyzeEmotions(text),
        calculateMisinformationScore(text),
        this.indicBert.extractRegionalFeatures(text),
      ]);

      // Ensemble scoring with weighted combination
      const ensembleScores = this.calculateEnsembleScores({
        indicBert: indicBertResult,
        hateSpeech: hateSpeechResult,
        emotion: emotionResult,
        ruleBased: ruleBased,
      });

      // Determine final classification
      const classification = this.determineClassification(ensembleScores);

      // Calculate risk level
      const riskLevel = determineRiskLevel(
        ensembleScores.misinformation,
        ensembleScores.toxicity
      );

      // Generate explainability report
      const explanation = this.generateExplanation({
        indicBert: indicBertResult,
        hateSpeech: hateSpeechResult,
        scores: ensembleScores,
      });

      const processingTime = Date.now() - startTime;

      return {
        success: true,
        classification: {
          primaryCategory: classification.category,
          subCategories: classification.subCategories,
          riskLevel,
          confidence: ensembleScores.overallConfidence,
        },
        scores: {
          misinformation: ensembleScores.misinformation,
          hateSpeech: ensembleScores.hateSpeech,
          toxicity: ensembleScores.toxicity,
          sentiment: emotionResult.sentiment.comparative,
          emotionalManipulation: emotionResult.emotionalManipulation.score,
          overallRisk: ensembleScores.overallRisk,
        },
        models: {
          indicBert: {
            misinfoScore: indicBertResult.misinformationScore,
            confidence: indicBertResult.confidence,
          },
          twitterRoberta: {
            hateScore: hateSpeechResult.hateSpeechScore,
            severity: hateSpeechResult.severity,
          },
          ruleBased: {
            misinfoScore: ruleBased.misinformationScore,
            sourceCredibility: ruleBased.breakdown.sourceCredibility,
          },
        },
        regionalContext: regionalFeatures,
        explainability: explanation,
        metadata: {
          processingTime,
          modelVersion: '2.0-hybrid',
          modelsUsed: ['IndicBERT', 'Twitter-RoBERTa', 'Rule-Based'],
        },
      };
    } catch (error) {
      logger.error('Hybrid classification error:', error);
      return this.getFallbackResponse(error);
    }
  }

  /**
   * Calculate ensemble scores using weighted combination
   */
  calculateEnsembleScores({ indicBert, hateSpeech, emotion, ruleBased }) {
    // Weighted ensemble for misinformation
    const misinformation = 
      indicBert.misinformationScore * 0.6 +  // IndicBERT primary
      ruleBased.misinformationScore * 0.3 +  // Rule-based secondary
      (emotion.emotionalManipulation.score > 0.7 ? 0.1 : 0); // Emotional manipulation bonus

    // Weighted ensemble for hate speech/toxicity
    const hateSpeechScore = hateSpeech.hateSpeechScore;
    const toxicity = Math.max(
      hateSpeechScore,
      emotion.toxicity.score
    );

    // Overall confidence (average of model confidences)
    const overallConfidence = (
      indicBert.confidence * 0.5 +
      hateSpeech.breakdown.roberta * 0.3 +
      ruleBased.confidence * 0.2
    );

    // Calculate overall risk (composite score)
    const overallRisk = 
      misinformation * 0.5 +
      toxicity * 0.35 +
      emotion.emotionalManipulation.score * 0.15;

    return {
      misinformation,
      hateSpeech: hateSpeechScore,
      toxicity,
      overallConfidence,
      overallRisk,
    };
  }

  /**
   * Determine final classification category
   */
  determineClassification(scores) {
    const subCategories = [];

    // Primary category determination
    let category = 'legitimate';

    if (scores.misinformation > 0.7) {
      category = 'misinformation';
      
      if (scores.misinformation > 0.85) {
        subCategories.push('fake_news');
      } else if (scores.misinformation > 0.7) {
        subCategories.push('misleading_content');
      }
    } else if (scores.hateSpeech > 0.7 || scores.toxicity > 0.7) {
      category = 'hate_speech';
      
      if (scores.hateSpeech > 0.8) {
        subCategories.push('targeted_harassment');
      }
      subCategories.push('abusive_language');
    } else if (scores.misinformation > 0.4 || scores.toxicity > 0.4) {
      category = 'inconclusive';
      subCategories.push('requires_human_review');
    }

    return {
      category,
      subCategories,
    };
  }

  /**
   * Generate human-readable explanation for transparency
   */
  generateExplanation({ indicBert, hateSpeech, scores }) {
    const triggers = [];
    const modelEvidence = [];

    // IndicBERT evidence
    if (indicBert.misinformationScore > 0.7) {
      triggers.push('High misinformation probability detected by IndicBERT');
      modelEvidence.push({
        model: 'IndicBERT',
        score: indicBert.misinformationScore,
        confidence: indicBert.confidence,
      });
    }

    // Hate speech evidence
    if (hateSpeech.hateSpeechScore > 0.7) {
      triggers.push(`${hateSpeech.severity} severity hate speech detected`);
      modelEvidence.push({
        model: 'Twitter-RoBERTa',
        score: hateSpeech.hateSpeechScore,
        breakdown: hateSpeech.breakdown,
      });
    }

    // Risk assessment
    const requiresHumanReview = 
      scores.overallRisk > 0.8 || 
      scores.overallConfidence < 0.6 ||
      (scores.misinformation > 0.6 && scores.misinformation < 0.8);

    return {
      triggers,
      modelEvidence,
      requiresHumanReview,
      confidence: scores.overallConfidence,
      reasoning: this.generateReasoning(triggers, scores),
    };
  }

  /**
   * Generate reasoning text for audit logs
   */
  generateReasoning(triggers, scores) {
    if (triggers.length === 0) {
      return 'Content appears legitimate with no significant risk indicators';
    }

    const risk = scores.overallRisk > 0.8 ? 'high' : 
                 scores.overallRisk > 0.6 ? 'moderate' : 'low';

    return `${triggers.length} risk indicator(s) detected with ${risk} overall risk. ` +
           `Primary concerns: ${triggers.join('; ')}. ` +
           `Confidence: ${(scores.overallConfidence * 100).toFixed(1)}%`;
  }

  /**
   * Fallback response for errors
   */
  getFallbackResponse(error) {
    return {
      success: false,
      error: error.message,
      classification: {
        primaryCategory: 'inconclusive',
        subCategories: ['processing_error'],
        riskLevel: 'medium',
        confidence: 0,
      },
      scores: {
        misinformation: 0,
        hateSpeech: 0,
        toxicity: 0,
        sentiment: 0,
        emotionalManipulation: 0,
        overallRisk: 0.5, // Default to medium risk for safety
      },
      explainability: {
        triggers: ['Processing error occurred'],
        requiresHumanReview: true,
        confidence: 0,
      },
    };
  }
}

// Singleton instance
let hybridClassifierInstance = null;

const getHybridClassifier = async () => {
  if (!hybridClassifierInstance) {
    hybridClassifierInstance = new HybridClassifier();
    await hybridClassifierInstance.initialize();
  }
  return hybridClassifierInstance;
};

module.exports = {
  HybridClassifier,
  getHybridClassifier,
};
