const crypto = require('crypto');

/**
 * Generate a unique ID with a prefix
 */
const generateUniqueId = (prefix) => {
  const timestamp = Date.now();
  const randomStr = crypto.randomBytes(4).toString('hex');
  return `${prefix}-${timestamp}-${randomStr}`;
};

/**
 * Sanitize user input to prevent XSS
 */
const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  return input
    .replace(/[<>]/g, '')
    .trim();
};

/**
 * Format Twitter handle (add @ if missing, validate)
 */
const formatTwitterHandle = (handle) => {
  if (!handle) return null;
  let formatted = handle.trim();
  if (!formatted.startsWith('@')) {
    formatted = '@' + formatted;
  }
  return formatted;
};

/**
 * Calculate pagination metadata
 */
const getPaginationMeta = (totalItems, page = 1, limit = 10) => {
  const totalPages = Math.ceil(totalItems / limit);
  const currentPage = Math.min(page, totalPages || 1);
  const hasNextPage = currentPage < totalPages;
  const hasPrevPage = currentPage > 1;

  return {
    totalItems,
    totalPages,
    currentPage,
    itemsPerPage: limit,
    hasNextPage,
    hasPrevPage,
  };
};

/**
 * Format API response
 */
const formatResponse = (success, data = null, message = null, meta = null) => {
  const response = { success };
  
  if (message) response.message = message;
  if (data !== null) response.data = data;
  if (meta) response.meta = meta;
  
  return response;
};

/**
 * Calculate confidence score average
 */
const calculateAverageConfidence = (scores) => {
  if (!Array.isArray(scores) || scores.length === 0) return 0;
  const sum = scores.reduce((acc, score) => acc + score, 0);
  return sum / scores.length;
};

/**
 * Determine risk level based on scores
 */
const determineRiskLevel = (misinformationScore, toxicityScore) => {
  const avgScore = (misinformationScore + toxicityScore) / 2;
  
  if (avgScore >= 0.9) return 'critical';
  if (avgScore >= 0.7) return 'high';
  if (avgScore >= 0.5) return 'medium';
  if (avgScore >= 0.3) return 'low';
  return 'very_low';
};

/**
 * Sleep utility for async operations
 */
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Chunk array into smaller arrays
 */
const chunkArray = (array, size) => {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
};

/**
 * Validate MongoDB ObjectId
 */
const isValidObjectId = (id) => {
  return /^[0-9a-fA-F]{24}$/.test(id);
};

/**
 * Extract hashtags from text
 */
const extractHashtags = (text) => {
  if (!text) return [];
  const hashtagRegex = /#[\w\u0900-\u097F]+/g;
  const matches = text.match(hashtagRegex);
  return matches ? matches.map(tag => tag.toLowerCase()) : [];
};

/**
 * Extract mentions from text
 */
const extractMentions = (text) => {
  if (!text) return [];
  const mentionRegex = /@[\w]+/g;
  const matches = text.match(mentionRegex);
  return matches ? matches.map(mention => mention.toLowerCase()) : [];
};

/**
 * Extract URLs from text
 */
const extractUrls = (text) => {
  if (!text) return [];
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const matches = text.match(urlRegex);
  return matches || [];
};

/**
 * Truncate text with ellipsis
 */
const truncateText = (text, maxLength = 100) => {
  if (!text || text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + '...';
};

/**
 * Get time difference in human-readable format
 */
const getTimeDifference = (date) => {
  const now = new Date();
  const diff = now - new Date(date);
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
  if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  return 'Just now';
};

module.exports = {
  generateUniqueId,
  sanitizeInput,
  formatTwitterHandle,
  getPaginationMeta,
  formatResponse,
  calculateAverageConfidence,
  determineRiskLevel,
  sleep,
  chunkArray,
  isValidObjectId,
  extractHashtags,
  extractMentions,
  extractUrls,
  truncateText,
  getTimeDifference,
};
