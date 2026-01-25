const { pipeline } = require('@xenova/transformers');
const logger = require('../utils/logger');

/**
 * Multi-model hate speech detector optimized for Indian content
 * Uses Twitter-RoBERTa for social media context + Indian language models
 */
class HateSpeechDetector {
  constructor() {
    this.twitterRoberta = null;
    this.teluguBert = null;
    this.isInitialized = false;
  }

  async initialize() {
    try {
      logger.info('Initializing hate speech detection models...');

      // Twitter-RoBERTa for social media hate speech
      this.twitterRoberta = await pipeline(
        'text-classification',
        'cardiffnlp/twitter-roberta-base-hate',
        { quantized: true }
      );

      // For production, use fine-tuned Telugu/Hindi hate speech model
      // this.teluguBert = await pipeline('text-classification', 'l3cube-pune/telugu-bert');

      this.isInitialized = true;
      logger.info('Hate speech models initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize hate speech models:', error);
      this.isInitialized = false;
    }
  }

  /**
   * Detect hate speech with multi-model ensemble
   */
  async detectHateSpeech(text) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    try {
      const results = await Promise.all([
        this.detectWithRoberta(text),
        this.detectIndianSlurage(text),
        this.detectTargetedHarassment(text),
      ]);

      const [robertaScore, slurScore, harassmentScore] = results;

      // Ensemble scoring
      const hateSpeechScore = Math.max(
        robertaScore * 0.6 + slurScore * 0.3 + harassmentScore * 0.1,
        0
      );

      return {
        hateSpeechScore,
        breakdown: {
          roberta: robertaScore,
          slurs: slurScore,
          harassment: harassmentScore,
        },
        isHateSpeech: hateSpeechScore > 0.7,
        severity: this.calculateSeverity(hateSpeechScore),
      };
    } catch (error) {
      logger.error('Hate speech detection error:', error);
      return {
        hateSpeechScore: 0,
        isHateSpeech: false,
        severity: 'none',
        error: error.message,
      };
    }
  }

  /**
   * Detect hate speech using Twitter-RoBERTa
   */
  async detectWithRoberta(text) {
    try {
      if (!this.twitterRoberta) return 0;

      const result = await this.twitterRoberta(text);
      const hateLabel = result.find(r => 
        r.label.toLowerCase().includes('hate') || 
        r.label.toLowerCase().includes('offensive')
      );

      return hateLabel ? hateLabel.score : 0;
    } catch (error) {
      logger.error('RoBERTa hate detection error:', error);
      return 0;
    }
  }

  /**
   * Detect Indian language slurs and abusive terms
   */
  detectIndianSlurage(text) {
    // Telugu slurs
    const teluguSlurs = [
      'బుడ్డి', 'మూర్ఖుడు', 'దుర్మార్గుడు',
    ];

    // Hindi slurs
    const hindiSlurs = [
      'बेवकूफ', 'मूर्ख', 'गधा', 'कमीना',
    ];

    // Transliterated slurs (common in code-mixed text)
    const transliteratedSlurs = [
      'buddhi', 'moorkhudu', 'bewakoof', 'gadha', 'kameena',
      'stupid', 'idiot', 'fool', // English slurs common in Indian social media
    ];

    const lowerText = text.toLowerCase();
    let slurCount = 0;

    [...teluguSlurs, ...hindiSlurs, ...transliteratedSlurs].forEach(slur => {
      if (text.includes(slur) || lowerText.includes(slur.toLowerCase())) {
        slurCount++;
      }
    });

    // Normalize to 0-1 score
    return Math.min(slurCount / 3, 1.0);
  }

  /**
   * Detect targeted harassment patterns
   */
  detectTargetedHarassment(text) {
    const harassmentPatterns = [
      // Doxxing patterns
      /\b\d{10}\b/, // Phone numbers
      /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i, // Email addresses

      // Threats
      /(?:kill|murder|harm|beat|attack|destroy)/i,
      /(?:जान से मार|खत्म कर|मारो)/i, // Hindi threats

      // Personal attacks with gender/caste slurs
      /(?:whore|slut|randi)/i,
      /(?:dalit|chamar|shudra)/i, // Casteist slurs

      // Coordinated harassment indicators
      /#(?:trend|boycott|expose)[a-z0-9]+/i,
    ];

    let matchCount = 0;
    harassmentPatterns.forEach(pattern => {
      if (pattern.test(text)) matchCount++;
    });

    return Math.min(matchCount / 5, 1.0);
  }

  /**
   * Calculate severity level
   */
  calculateSeverity(score) {
    if (score >= 0.9) return 'critical';
    if (score >= 0.7) return 'high';
    if (score >= 0.5) return 'medium';
    if (score >= 0.3) return 'low';
    return 'none';
  }

  /**
   * Detect communal hatred (critical for Indian context)
   */
  detectCommunalHatred(text) {
    const communalKeywords = [
      // Religious polarization
      /(?:hindu|muslim|christian|sikh)\s+(?:terrorist|traitor|anti-national)/i,
      /(?:love jihad|land jihad|corona jihad)/i,
      /(?:kafir|kuffar|infidel)/i,

      // Political polarization
      /(?:bhakt|librandu|sickulars|presstitute)/i,
      /(?:anti-national|urban naxal|tukde tukde)/i,
    ];

    const hasCommunalContent = communalKeywords.some(pattern => pattern.test(text));

    return {
      isCommunal: hasCommunalContent,
      score: hasCommunalContent ? 0.8 : 0,
    };
  }

  /**
   * Generate explainability report (for audit logs)
   */
  generateExplanation(text, scores) {
    const triggers = [];

    if (scores.roberta > 0.7) {
      triggers.push('High hate speech probability detected by RoBERTa model');
    }

    if (scores.slurs > 0.5) {
      triggers.push('Contains abusive language or slurs');
    }

    if (scores.harassment > 0.5) {
      triggers.push('Contains harassment or threatening language');
    }

    return {
      triggers,
      confidence: Math.max(...Object.values(scores)),
      humanReviewRecommended: scores.roberta > 0.8 || scores.harassment > 0.7,
    };
  }
}

// Singleton instance
let hateSpeechInstance = null;

const getHateSpeechDetector = async () => {
  if (!hateSpeechInstance) {
    hateSpeechInstance = new HateSpeechDetector();
    await hateSpeechInstance.initialize();
  }
  return hateSpeechInstance;
};

module.exports = {
  HateSpeechDetector,
  getHateSpeechDetector,
};
