const natural = require('natural');
const { extractHashtags, extractMentions, extractUrls } = require('../utils/helpers');

const tokenizer = new natural.WordTokenizer();
const stemmer = natural.PorterStemmer;

/**
 * Clean and normalize text
 */
const cleanText = (text) => {
  if (!text) return '';
  
  // Remove URLs
  let cleaned = text.replace(/https?:\/\/\S+/g, '');
  
  // Remove extra whitespace
  cleaned = cleaned.replace(/\s+/g, ' ').trim();
  
  // Remove special characters but keep some punctuation
  cleaned = cleaned.replace(/[^\w\s\u0900-\u097F.!?,@#-]/g, '');
  
  return cleaned;
};

/**
 * Tokenize text into words
 */
const tokenizeText = (text) => {
  if (!text) return [];
  const cleaned = cleanText(text);
  return tokenizer.tokenize(cleaned.toLowerCase());
};

/**
 * Remove stopwords from token array
 */
const removeStopwords = (tokens, language = 'en') => {
  const stopwords = natural.stopwords;
  return tokens.filter(token => !stopwords.includes(token));
};

/**
 * Stem words to their root form
 */
const stemTokens = (tokens) => {
  return tokens.map(token => stemmer.stem(token));
};

/**
 * Extract features from text
 */
const extractFeatures = (text) => {
  const features = {
    originalLength: text.length,
    cleanedLength: cleanText(text).length,
    wordCount: tokenizeText(text).length,
    hashtags: extractHashtags(text),
    mentions: extractMentions(text),
    urls: extractUrls(text),
    hasUrls: extractUrls(text).length > 0,
    hasHashtags: extractHashtags(text).length > 0,
    hasMentions: extractMentions(text).length > 0,
    exclamationCount: (text.match(/!/g) || []).length,
    questionMarkCount: (text.match(/\?/g) || []).length,
    capsCount: (text.match(/[A-Z]/g) || []).length,
    capsRatio: 0,
  };

  if (features.originalLength > 0) {
    features.capsRatio = features.capsCount / features.originalLength;
  }

  return features;
};

/**
 * Detect language patterns
 */
const detectLanguagePatterns = (text) => {
  const lowerText = text.toLowerCase();
  
  const urgentWords = ['urgent', 'breaking', 'alert', 'emergency', 'immediately', 'now', 'asap'];
  const fearWords = ['danger', 'threat', 'fear', 'scared', 'terror', 'panic', 'disaster'];
  const actionWords = ['share', 'retweet', 'spread', 'forward', 'tell everyone', 'must see'];
  const claimWords = ['they say', 'rumor', 'allegedly', 'sources say', 'unconfirmed'];

  return {
    hasUrgentLanguage: urgentWords.some(word => lowerText.includes(word)),
    hasFearMongering: fearWords.some(word => lowerText.includes(word)),
    hasCallToAction: actionWords.some(word => lowerText.includes(word)),
    hasUnverifiableClaims: claimWords.some(word => lowerText.includes(word)),
  };
};

/**
 * Calculate text similarity using TF-IDF
 */
const calculateSimilarity = (text1, text2) => {
  const TfIdf = natural.TfIdf;
  const tfidf = new TfIdf();
  
  tfidf.addDocument(text1);
  tfidf.addDocument(text2);
  
  // Get terms from first document
  const terms1 = [];
  tfidf.listTerms(0).forEach(item => terms1.push(item.term));
  
  // Calculate similarity score
  let similarity = 0;
  terms1.forEach(term => {
    const score1 = tfidf.tfidf(term, 0);
    const score2 = tfidf.tfidf(term, 1);
    similarity += Math.min(score1, score2);
  });
  
  return Math.min(similarity, 1);
};

/**
 * Preprocess text for NLP analysis
 */
const preprocessText = (text, options = {}) => {
  const {
    removeStops = true,
    applyStemming = false,
    extractMetadata = true,
  } = options;

  const cleaned = cleanText(text);
  let tokens = tokenizeText(cleaned);

  if (removeStops) {
    tokens = removeStopwords(tokens);
  }

  if (applyStemming) {
    tokens = stemTokens(tokens);
  }

  const result = {
    original: text,
    cleaned,
    tokens,
  };

  if (extractMetadata) {
    result.features = extractFeatures(text);
    result.languagePatterns = detectLanguagePatterns(text);
  }

  return result;
};

module.exports = {
  cleanText,
  tokenizeText,
  removeStopwords,
  stemTokens,
  extractFeatures,
  detectLanguagePatterns,
  calculateSimilarity,
  preprocessText,
};
