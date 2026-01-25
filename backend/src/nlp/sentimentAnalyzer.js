const Sentiment = require('sentiment');
const logger = require('../utils/logger');

const sentiment = new Sentiment();

/**
 * Analyze sentiment of text
 */
const analyzeSentiment = (text) => {
  try {
    if (!text || typeof text !== 'string') {
      return {
        score: 0,
        comparative: 0,
        positive: [],
        negative: [],
        neutral: true,
      };
    }

    const result = sentiment.analyze(text);
    
    return {
      score: result.score,
      comparative: result.comparative,
      positive: result.positive,
      negative: result.negative,
      neutral: result.score === 0,
      sentiment: getSentimentLabel(result.comparative),
    };
  } catch (error) {
    logger.error('Sentiment analysis error:', error);
    return {
      score: 0,
      comparative: 0,
      positive: [],
      negative: [],
      neutral: true,
      sentiment: 'neutral',
    };
  }
};

/**
 * Get sentiment label from comparative score
 */
const getSentimentLabel = (comparative) => {
  if (comparative > 0.5) return 'very_positive';
  if (comparative > 0) return 'positive';
  if (comparative < -0.5) return 'very_negative';
  if (comparative < 0) return 'negative';
  return 'neutral';
};

/**
 * Calculate emotional manipulation score
 */
const calculateEmotionalManipulation = (text, sentimentResult) => {
  const lowerText = text.toLowerCase();
  
  // Keywords indicating emotional manipulation
  const emotionalKeywords = {
    fear: ['scared', 'terrified', 'afraid', 'panic', 'horror', 'nightmare'],
    anger: ['outraged', 'furious', 'angry', 'hate', 'disgusted', 'enraged'],
    urgency: ['now', 'immediately', 'urgent', 'breaking', 'alert', 'emergency'],
    exaggeration: ['always', 'never', 'everyone', 'nobody', 'all', 'none'],
  };

  let manipulationScore = 0;
  let totalKeywords = 0;

  Object.values(emotionalKeywords).forEach(keywords => {
    keywords.forEach(keyword => {
      if (lowerText.includes(keyword)) {
        manipulationScore += 1;
        totalKeywords += 1;
      }
    });
  });

  // Consider extreme sentiment scores as potential manipulation
  if (Math.abs(sentimentResult.comparative) > 0.7) {
    manipulationScore += 2;
  }

  // Excessive punctuation (!!!!, ????)
  const exclamationCount = (text.match(/!{2,}/g) || []).length;
  const questionCount = (text.match(/\?{2,}/g) || []).length;
  manipulationScore += (exclamationCount + questionCount);

  // Normalize score to 0-1 range
  const normalizedScore = Math.min(manipulationScore / 10, 1);

  return {
    score: normalizedScore,
    totalKeywords,
    exclamationCount,
    questionCount,
  };
};

/**
 * Analyze toxicity/hate speech indicators
 */
const analyzeToxicity = (text) => {
  const lowerText = text.toLowerCase();
  
  const toxicIndicators = {
    profanity: ['damn', 'hell', 'crap', 'stupid', 'idiot', 'fool'],
    hate: ['hate', 'disgusting', 'pathetic', 'loser', 'trash'],
    threats: ['threat', 'destroy', 'kill', 'attack', 'fight'],
    discrimination: ['racist', 'sexist', 'bigot', 'discrimination'],
  };

  let toxicityScore = 0;
  const foundIndicators = [];

  Object.entries(toxicIndicators).forEach(([category, keywords]) => {
    keywords.forEach(keyword => {
      if (lowerText.includes(keyword)) {
        toxicityScore += 1;
        foundIndicators.push({ category, keyword });
      }
    });
  });

  // Check for ALL CAPS (aggressive tone)
  const capsWords = text.match(/\b[A-Z]{3,}\b/g) || [];
  if (capsWords.length > 2) {
    toxicityScore += capsWords.length * 0.5;
  }

  // Normalize to 0-1 range
  const normalizedScore = Math.min(toxicityScore / 8, 1);

  return {
    score: normalizedScore,
    foundIndicators,
    capsWordsCount: capsWords.length,
  };
};

/**
 * Comprehensive sentiment and emotion analysis
 */
const analyzeEmotions = (text) => {
  const sentimentResult = analyzeSentiment(text);
  const emotionalManipulation = calculateEmotionalManipulation(text, sentimentResult);
  const toxicity = analyzeToxicity(text);

  return {
    sentiment: sentimentResult,
    emotionalManipulation,
    toxicity,
    overallEmotionalScore: (
      Math.abs(sentimentResult.comparative) * 0.3 +
      emotionalManipulation.score * 0.4 +
      toxicity.score * 0.3
    ),
  };
};

module.exports = {
  analyzeSentiment,
  getSentimentLabel,
  calculateEmotionalManipulation,
  analyzeToxicity,
  analyzeEmotions,
};
