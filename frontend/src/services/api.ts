import axios, { AxiosError, AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { socketService } from './socketService';

// API Configuration
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api';
const API_VERSION = import.meta.env.VITE_API_VERSION || 'v1';
const API_TIMEOUT = parseInt(import.meta.env.VITE_API_TIMEOUT || '30000');

// Token storage keys
const TOKEN_KEY = 'accessToken';
const REFRESH_TOKEN_KEY = 'refreshToken';
const TOKEN_EXPIRY_KEY = 'tokenExpiry';

// Error codes
export const ErrorCodes = {
  UNAUTHORIZED: 'UNAUTHORIZED',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  INVALID_TOKEN: 'INVALID_TOKEN',
  NETWORK_ERROR: 'NETWORK_ERROR',
  RATE_LIMITED: 'RATE_LIMITED',
  SERVER_ERROR: 'SERVER_ERROR',
};

// Custom error class
export class ApiError extends Error {
  code: string;
  status: number;
  details?: any;

  constructor(message: string, code: string, status: number, details?: any) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

// Create API client instance
export const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/${API_VERSION}`,
  timeout: API_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  withCredentials: true, // For cookie-based refresh tokens
});

// Retry configuration
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000;
const RETRYABLE_CODES = [408, 429, 500, 502, 503, 504];

// Request queue for token refresh
let isRefreshing = false;
let refreshSubscribers: Array<(token: string) => void> = [];

const subscribeTokenRefresh = (callback: (token: string) => void) => {
  refreshSubscribers.push(callback);
};

const onTokenRefreshed = (token: string) => {
  refreshSubscribers.forEach((callback) => callback(token));
  refreshSubscribers = [];
};

// Token management
export const TokenManager = {
  getAccessToken: (): string | null => {
    return localStorage.getItem(TOKEN_KEY);
  },

  setAccessToken: (token: string, expiresIn?: number): void => {
    localStorage.setItem(TOKEN_KEY, token);
    if (expiresIn) {
      const expiry = Date.now() + expiresIn * 1000;
      localStorage.setItem(TOKEN_EXPIRY_KEY, expiry.toString());
    }
  },

  getRefreshToken: (): string | null => {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  },

  setRefreshToken: (token: string): void => {
    localStorage.setItem(REFRESH_TOKEN_KEY, token);
  },

  isTokenExpired: (): boolean => {
    const expiry = localStorage.getItem(TOKEN_EXPIRY_KEY);
    if (!expiry) return false;
    return Date.now() >= parseInt(expiry) - 60000; // 1 minute buffer
  },

  clearTokens: (): void => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(TOKEN_EXPIRY_KEY);
    localStorage.removeItem('persist:auth');
  },

  isAuthenticated: (): boolean => {
    const token = TokenManager.getAccessToken();
    return !!token && !TokenManager.isTokenExpired();
  },
};

// Request interceptor
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Add request ID for tracing
    config.headers['X-Request-ID'] = generateRequestId();

    // Add auth token
    const token = TokenManager.getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Add timestamp for cache busting if needed
    if (config.method === 'get' && config.params?.noCache) {
      config.params._t = Date.now();
      delete config.params.noCache;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  async (error: AxiosError<any>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean; _retryCount?: number };

    // Handle network errors
    if (!error.response) {
      throw new ApiError(
        'Network error. Please check your connection.',
        ErrorCodes.NETWORK_ERROR,
        0
      );
    }

    const { status, data } = error.response;

    // Handle 401 Unauthorized
    if (status === 401) {
      const errorCode = data?.error?.code || data?.code;

      // If token expired, try to refresh
      if (errorCode === ErrorCodes.TOKEN_EXPIRED && !originalRequest._retry) {
        originalRequest._retry = true;

        if (isRefreshing) {
          // Wait for token refresh
          return new Promise((resolve) => {
            subscribeTokenRefresh((token: string) => {
              originalRequest.headers.Authorization = `Bearer ${token}`;
              resolve(apiClient(originalRequest));
            });
          });
        }

        isRefreshing = true;

        try {
          const refreshToken = TokenManager.getRefreshToken();
          if (!refreshToken) {
            throw new Error('No refresh token');
          }

          // Call refresh endpoint
          const response = await axios.post(`${API_BASE_URL}/${API_VERSION}/auth/refresh`, {
            refreshToken,
          });

          const { accessToken, refreshToken: nextRefreshToken, expiresIn } = response.data.data;
          TokenManager.setAccessToken(accessToken, expiresIn);
          if (nextRefreshToken) {
            TokenManager.setRefreshToken(nextRefreshToken);
          }
          
          isRefreshing = false;
          onTokenRefreshed(accessToken);

          // Retry original request
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return apiClient(originalRequest);
        } catch (refreshError) {
          isRefreshing = false;
          TokenManager.clearTokens();
          socketService.disconnect();
          
          // Redirect to login
          window.location.href = '/?session_expired=true';
          
          throw new ApiError(
            'Session expired. Please login again.',
            ErrorCodes.TOKEN_EXPIRED,
            401
          );
        }
      }

      // Clear tokens and redirect for other 401 errors
      TokenManager.clearTokens();
      socketService.disconnect();
      window.location.href = '/';
      
      throw new ApiError(
        data?.message || 'Unauthorized',
        errorCode || ErrorCodes.UNAUTHORIZED,
        401,
        data?.error
      );
    }

    // Handle 429 Rate Limited
    if (status === 429) {
      const retryAfter = error.response.headers['retry-after'] || 60;
      throw new ApiError(
        `Rate limited. Please try again in ${retryAfter} seconds.`,
        ErrorCodes.RATE_LIMITED,
        429,
        { retryAfter: parseInt(retryAfter as string) }
      );
    }

    // Handle retryable errors
    if (RETRYABLE_CODES.includes(status)) {
      originalRequest._retryCount = originalRequest._retryCount || 0;
      
      if (originalRequest._retryCount < MAX_RETRIES) {
        originalRequest._retryCount++;
        
        await new Promise((resolve) => 
          setTimeout(resolve, RETRY_DELAY * originalRequest._retryCount!)
        );
        
        return apiClient(originalRequest);
      }
    }

    // Handle other errors
    throw new ApiError(
      data?.message || 'An error occurred',
      data?.error?.code || ErrorCodes.SERVER_ERROR,
      status,
      data?.error
    );
  }
);

// Helper to generate request ID
function generateRequestId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// API methods with proper typing
export const api = {
  get: <T = any>(url: string, config?: AxiosRequestConfig) => 
    apiClient.get<T>(url, config).then(res => res.data),

  post: <T = any>(url: string, data?: any, config?: AxiosRequestConfig) => 
    apiClient.post<T>(url, data, config).then(res => res.data),

  put: <T = any>(url: string, data?: any, config?: AxiosRequestConfig) => 
    apiClient.put<T>(url, data, config).then(res => res.data),

  patch: <T = any>(url: string, data?: any, config?: AxiosRequestConfig) => 
    apiClient.patch<T>(url, data, config).then(res => res.data),

  delete: <T = any>(url: string, config?: AxiosRequestConfig) => 
    apiClient.delete<T>(url, config).then(res => res.data),
};

// Legacy export for backward compatibility
export default apiClient;
