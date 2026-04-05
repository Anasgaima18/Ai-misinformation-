import apiClient from './api';

export interface NLPAnalysisResult {
  success: boolean;
  classification: {
    primaryCategory: string;
    subCategories: string[];
    riskLevel: string;
    confidence: number;
  };
  scores: {
    misinformation: number;
    hateSpeech: number;
    toxicity: number;
    sentiment: number;
    emotionalManipulation: number;
    overallRisk: number;
  };
  models: {
    indicBert: {
      misinfoScore: number;
      confidence: number;
    };
    twitterRoberta: {
      hateScore: number;
      severity: string;
    };
    ruleBased: {
      misinfoScore: number;
      sourceCredibility: number;
    };
  };
  regionalContext?: any;
  explainability: {
    triggers: string[];
    requiresHumanReview: boolean;
    confidence: number;
    reasoning?: string;
  };
  metadata: {
    processingTime: number;
    modelVersion: string;
    modelsUsed: string[];
    analyzedAt: string;
  };
}

export interface SentimentResult {
  sentiment: {
    score: number;
    comparative: number;
    positive: string[];
    negative: string[];
    neutral: boolean;
    sentiment: string;
  };
  emotionalManipulation: {
    score: number;
    totalKeywords: number;
    exclamationCount: number;
    questionCount: number;
  };
  toxicity: {
    score: number;
    foundIndicators: Array<{ category: string; keyword: string }>;
    capsWordsCount: number;
  };
  overallEmotionalScore: number;
}

/**
 * Analyze text using hybrid NLP classifier
 */
export const analyzeText = async (text: string, metadata?: any) => {
  return apiClient.post<{ data: NLPAnalysisResult }>('/nlp/analyze', { text, metadata });
};

/**
 * Quick sentiment analysis
 */
export const analyzeSentiment = async (text: string) => {
  return apiClient.post<{ data: SentimentResult }>('/nlp/sentiment', { text });
};

/**
 * Quick misinformation detection
 */
export const detectMisinformation = async (text: string) => {
  return apiClient.post('/nlp/misinformation', { text });
};

/**
 * Batch analyze multiple texts
 */
export const analyzeBatch = async (texts: string[]) => {
  return apiClient.post('/nlp/batch', { texts });
};

/**
 * Get NLP model status
 */
export const getNLPModelStatus = async () => {
  return apiClient.get('/nlp/status');
};
