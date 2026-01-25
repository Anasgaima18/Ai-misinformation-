const logger = require('../utils/logger');
const { preprocessText } = require('./textPreprocessor');

/**
 * Detect misinformation indicators in text
 */
const detectMisinformationIndicators = (text) => {
  const lowerText = text.toLowerCase();
  
  const indicators = {
    // Unverified claims
    unverifiedClaims: [
      'they say', 'people say', 'sources say', 'allegedly', 
      'rumor', 'reportedly', 'unconfirmed', 'claims that'
    ],
    
    // Sensationalism
    sensational: [
      'shocking', 'unbelievable', 'you won\'t believe', 
      'mind-blowing', 'secret', 'hidden truth', 'exposed'
    ],
    
    // Conspiracy language
    conspiracy: [
      'cover-up', 'conspiracy', 'they don\'t want you to know',
      'wake up', 'sheeple', 'mainstream media lies'
    ],
    
    // Lack of sources
    noSource: [
      'no one is talking about', 'media blackout', 
      'they\'re hiding', 'deleted', 'censored'
    ],
    
    // False authority
    falseAuthority: [
      'doctors hate this', 'one weird trick', 
      'scientists discovered', 'study shows'
    ],
  };

  const foundIndicators = {};
  let totalScore = 0;

  Object.entries(indicators).forEach(([category, phrases]) => {
    const matches = [];
    phrases.forEach(phrase => {
      if (lowerText.includes(phrase)) {
        matches.push(phrase);
        totalScore += 1;
      }
    });
    if (matches.length > 0) {
      foundIndicators[category] = matches;
    }
  });

  return {
    score: Math.min(totalScore / 5, 1), // Normalize to 0-1
    indicators: foundIndicators,
    indicatorCount: totalScore,
  };
};

/**
 * Analyze source credibility based on text content
 */
const analyzeSourceCredibility = (text) => {
  const lowerText = text.toLowerCase();
  
  // Check for source citations
  const hasLinks = /https?:\/\//.test(text);
  const hasQuotes = /"[^"]*"/.test(text);
  const hasCitations = /\[[0-9]+\]/.test(text) || /\([0-9]{4}\)/.test(text);
  
  // Reliable source indicators
  const reliableSources = [
    'study', 'research', 'university', 'journal', 'published',
    'according to', 'report', 'official', 'government'
  ];
  
  const unreliableSources = [
    'facebook post', 'whatsapp', 'forwarded', 'viral',
    'my friend', 'someone said'
  ];

  let reliableCount = 0;
  let unreliableCount = 0;

  reliableSources.forEach(term => {
    if (lowerText.includes(term)) reliableCount++;
  });

  unreliableSources.forEach(term => {
    if (lowerText.includes(term)) unreliableCount++;
  });

  const credibilityScore = Math.max(0, Math.min(1, 
    (reliableCount * 0.2 + (hasLinks ? 0.2 : 0) + (hasQuotes ? 0.1 : 0) + (hasCitations ? 0.2 : 0) - unreliableCount * 0.15)
  ));

  return {
    hasReliableSources: reliableCount > 0,
    sourcesProvided: hasLinks || hasQuotes || hasCitations,
    sourceQualityScore: credibilityScore,
    reliableIndicators: reliableCount,
    unreliableIndicators: unreliableCount,
  };
};

/**
 * Detect clickbait patterns
 */
const detectClickbait = (text) => {
  const clickbaitPatterns = [
    /you won't believe/i,
    /what happened next/i,
    /doctors hate/i,
    /one weird trick/i,
    /this is why/i,
    /number \d+ will/i,
    /\d+ things/i,
    /shocking/i,
    /mind[- ]?blowing/i,
  ];

  let clickbaitScore = 0;
  const matchedPatterns = [];

  clickbaitPatterns.forEach(pattern => {
    if (pattern.test(text)) {
      clickbaitScore += 1;
      matchedPatterns.push(pattern.toString());
    }
  });

  // Check for excessive punctuation
  const exclamations = (text.match(/!/g) || []).length;
  if (exclamations > 2) clickbaitScore += 0.5;

  // Check for ALL CAPS in title/first line
  const firstLine = text.split('\n')[0];
  const capsRatio = (firstLine.match(/[A-Z]/g) || []).length / firstLine.length;
  if (capsRatio > 0.5) clickbaitScore += 0.5;

  return {
    isClickbait: clickbaitScore > 1,
    score: Math.min(clickbaitScore / 5, 1),
    matchedPatterns,
  };
};

/**
 * Calculate overall misinformation score
 */
const calculateMisinformationScore = (text, options = {}) => {
  try {
    const preprocessed = preprocessText(text);
    const misinfoIndicators = detectMisinformationIndicators(text);
    const sourceCredibility = analyzeSourceCredibility(text);
    const clickbait = detectClickbait(text);

    // Weighted scoring
    const weights = {
      indicators: 0.35,
      sourceCredibility: 0.30,
      clickbait: 0.20,
      languagePatterns: 0.15,
    };

    const languagePatternsScore = (
      (preprocessed.languagePatterns.hasUrgentLanguage ? 0.25 : 0) +
      (preprocessed.languagePatterns.hasFearMongering ? 0.25 : 0) +
      (preprocessed.languagePatterns.hasCallToAction ? 0.25 : 0) +
      (preprocessed.languagePatterns.hasUnverifiableClaims ? 0.25 : 0)
    );

    const finalScore = (
      misinfoIndicators.score * weights.indicators +
      (1 - sourceCredibility.sourceQualityScore) * weights.sourceCredibility +
      clickbait.score * weights.clickbait +
      languagePatternsScore * weights.languagePatterns
    );

    return {
      misinformationScore: Math.min(finalScore, 1),
      confidence: calculateConfidence(misinfoIndicators, sourceCredibility, clickbait),
      breakdown: {
        indicators: misinfoIndicators,
        sourceCredibility,
        clickbait,
        languagePatterns: preprocessed.languagePatterns,
      },
    };
  } catch (error) {
    logger.error('Misinformation detection error:', error);
    return {
      misinformationScore: 0,
      confidence: 0,
      breakdown: {},
      error: error.message,
    };
  }
};

/**
 * Calculate confidence level of the analysis
 */
const calculateConfidence = (indicators, credibility, clickbait) => {
  // Higher confidence when we have clear signals
  let confidence = 0.5; // Base confidence

  if (indicators.indicatorCount > 3) confidence += 0.2;
  if (credibility.sourcesProvided) confidence += 0.15;
  if (clickbait.matchedPatterns.length > 0) confidence += 0.15;

  return Math.min(confidence, 1);
};

/**
 * Classify content type
 */
const classifyContentType = (text, misinfoScore, toxicityScore) => {
  // Determine primary category
  let primaryCategory = 'legitimate';
  const subCategories = [];

  if (misinfoScore > 0.7) {
    primaryCategory = 'misinformation';
    
    if (text.toLowerCase().includes('election') || text.toLowerCase().includes('vote')) {
      subCategories.push('election_misinformation');
    }
    if (text.toLowerCase().includes('health') || text.toLowerCase().includes('medicine')) {
      subCategories.push('health_misinformation');
    }
    if (text.toLowerCase().includes('politics') || text.toLowerCase().includes('government')) {
      subCategories.push('political_misinformation');
    }
  } else if (toxicityScore > 0.7) {
    primaryCategory = 'hate_speech';
    subCategories.push('personal_attack');
  } else if (misinfoScore > 0.4 && misinfoScore <= 0.7) {
    primaryCategory = 'inconclusive';
  }

  return {
    primaryCategory,
    subCategories,
  };
};

module.exports = {
  detectMisinformationIndicators,
  analyzeSourceCredibility,
  detectClickbait,
  calculateMisinformationScore,
  classifyContentType,
};
