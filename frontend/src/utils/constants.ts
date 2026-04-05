// Application Constants

export const USER_TYPES = {
  CITIZEN: 'citizen',
  JOURNALIST: 'journalist',
  GOVERNMENT: 'government',
  REVIEWER: 'reviewer',
} as const;

export const REPORT_CATEGORIES = {
  MISINFORMATION: 'misinformation',
  HATE_SPEECH: 'hate_speech',
  SPAM: 'spam',
  MANIPULATION: 'manipulation',
  OTHER: 'other',
} as const;

export const URGENCY_LEVELS = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
} as const;

export const REPORT_STATUS = {
  SUBMITTED: 'submitted',
  UNDER_REVIEW: 'under_review',
  CLASSIFIED: 'classified',
  RESOLVED: 'resolved',
  REJECTED: 'rejected',
} as const;

export const CLASSIFICATION_TYPES = {
  MISINFORMATION: 'misinformation',
  HATE_SPEECH: 'hate_speech',
  SAFE: 'safe',
  SPAM: 'spam',
  NEEDS_REVIEW: 'needs_review',
} as const;

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    LOGOUT: '/auth/logout',
    PROFILE: '/auth/profile',
  },
  REPORTS: {
    LIST: '/reports',
    CREATE: '/reports',
    DETAIL: (id: string) => `/reports/${id}`,
    UPDATE: (id: string) => `/reports/${id}`,
  },
  CLASSIFICATIONS: {
    LIST: '/classifications',
    DETAIL: (id: string) => `/classifications/${id}`,
  },
  ANALYTICS: {
    OVERVIEW: '/analytics/overview',
    TRENDS: '/analytics/trends',
  },
} as const;

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  USER_DATA: 'user_data',
  THEME: 'theme',
} as const;
