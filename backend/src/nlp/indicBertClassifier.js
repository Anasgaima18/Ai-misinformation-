const { pipeline } = require('@xenova/transformers');
const logger = require('../utils/logger');

/**
 * IndicBERT-based classifier for Indian language content
 * Supports Telugu, Hindi, English, and code-mixed text
 */
class IndicBertClassifier {
  constructor() {
    this.misinfoClassifier = null;
    this.sentimentClassifier = null;
    this.isInitialized = false;
  }

  /**
   * Initialize IndicBERT models
   */
  async initialize() {
    try {
      logger.info('Initializing IndicBERT models...');

      // Load IndicBERT for misinformation detection
      // In production, replace with your fine-tuned model
      this.misinfoClassifier = await pipeline(
        'text-classification',
        'ai4bharat/indic-bert',
        { quantized: true } // Use quantized model for faster inference
      );

      // Load sentiment/tone analyzer for Indian languages
      this.sentimentClassifier = await pipeline(
        'sentiment-analysis',
        'cardiffnlp/twitter-roberta-base-sentiment-latest'
      );

      this.isInitialized = true;
      logger.info('IndicBERT models initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize IndicBERT:', error);
      this.isInitialized = false;
    }
  }

  /**
   * Classify content for misinformation
   */
  async classifyMisinformation(text) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    try {
      // Preprocess for Indian languages (handle transliteration)
      const processedText = this.preprocessIndianText(text);

      const result = await this.misinfoClassifier(processedText, {
        top_k: null, // Get all class probabilities
      });

      return {
        misinformationScore: this.extractMisinfoScore(result),
        confidence: result[0]?.score || 0,
        rawPredictions: result,
      };
    } catch (error) {
      logger.error('IndicBERT misinformation classification error:', error);
      return {
        misinformationScore: 0,
        confidence: 0,
        error: error.message,
      };
    }
  }

  /**
   * Analyze sentiment and tone
   */
  async analyzeSentiment(text) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    try {
      const result = await this.sentimentClassifier(text);

      return {
        label: result[0]?.label.toLowerCase() || 'neutral',
        score: result[0]?.score || 0,
        sentiment: this.mapSentimentScore(result[0]),
      };
    } catch (error) {
      logger.error('Sentiment analysis error:', error);
      return {
        label: 'neutral',
        score: 0,
        sentiment: 0,
      };
    }
  }

  /**
   * Preprocess text for Indian language models
   * Handles code-mixing, transliteration, and regional scripts
   */
  preprocessIndianText(text) {
    if (!text) return '';

    // Handle common transliterations
    let processed = text
      .replace(/kya/gi, 'क्या')
      .replace(/hai/gi, 'है')
      .replace(/nahi/gi, 'नहीं');

    // Normalize whitespace
    processed = processed.replace(/\s+/g, ' ').trim();

    // Remove excessive punctuation (common in emotional/fake posts)
    processed = processed.replace(/([!?]){3,}/g, '$1$1');

    return processed;
  }

  /**
   * Extract misinformation score from model output
   */
  extractMisinfoScore(result) {
    if (!result || !result.length) return 0;

    // Map model labels to misinformation probability
    const labelMap = {
      fake: 1.0,
      misleading: 0.8,
      suspicious: 0.6,
      uncertain: 0.4,
      credible: 0.2,
      verified: 0.0,
    };

    const topResult = result[0];
    const baseScore = labelMap[topResult.label.toLowerCase()] || 0.5;

    // Weight by confidence
    return baseScore * topResult.score;
  }

  /**
   * Map sentiment to numerical score (-1 to 1)
   */
  mapSentimentScore(result) {
    if (!result) return 0;

    const sentimentMap = {
      positive: 1.0,
      neutral: 0.0,
      negative: -1.0,
    };

    return (sentimentMap[result.label.toLowerCase()] || 0) * result.score;
  }

  /**
   * Detect code-mixing patterns
   */
  detectCodeMixing(text) {
    // Check for mix of Devanagari, Telugu, and Latin scripts
    const hasDevanagari = /[\u0900-\u097F]/.test(text);
    const hasTelugu = /[\u0C00-\u0C7F]/.test(text);
    const hasLatin = /[a-zA-Z]/.test(text);

    const scriptCount = [hasDevanagari, hasTelugu, hasLatin].filter(Boolean).length;

    return {
      isCodeMixed: scriptCount > 1,
      scripts: {
        devanagari: hasDevanagari,
        telugu: hasTelugu,
        latin: hasLatin,
      },
    };
  }

  /**
   * Extract regional context features
   */
  extractRegionalFeatures(text) {
    const features = {
      hasTeluguScript: /[\u0C00-\u0C7F]/.test(text),
      hasHindiScript: /[\u0900-\u097F]/.test(text),
      hasRegionalHashtags: /#(telangana|andhra|hyderabad|vijayawada)/gi.test(text),
      hasRegionalMentions: /@(ktr|jagan|kcr)/gi.test(text),
      codeMixing: this.detectCodeMixing(text),
    };

    return features;
  }
}

// Singleton instance
let indicBertInstance = null;

const getIndicBertClassifier = async () => {
  if (!indicBertInstance) {
    indicBertInstance = new IndicBertClassifier();
    await indicBertInstance.initialize();
  }
  return indicBertInstance;
};

module.exports = {
  IndicBertClassifier,
  getIndicBertClassifier,
};
