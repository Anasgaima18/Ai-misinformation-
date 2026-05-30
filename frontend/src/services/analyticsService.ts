import apiClient from './api';
import { socketService } from './socketService';

// ============================================================================
// Types
// ============================================================================

export interface DashboardStats {
  overview?: {
    totalReports: number;
    totalClassifications?: number;
    totalUsers?: number;
    averageProcessingTime?: number;
    pendingReports?: number;
    classifiedReports?: number;
    verifiedReports?: number;
    activeUsers?: number;
    avgResponseTime?: number;
  };
  classificationsByRisk?: Record<string, number>;
  reportsByCategory?: Record<string, number>;
  recentReports?: Array<Record<string, unknown>>;
  riskDistribution?: {
    low: number;
    medium: number;
    high: number;
    critical: number;
  };
  categoryBreakdown?: Record<string, number>;
  recentActivity?: Array<{
    id: string;
    type: string;
    message: string;
    timestamp: string;
    user?: string;
  }>;
  performance?: {
    accuracyRate: number;
    processingSpeed: number;
    userSatisfaction: number;
  };
}

export interface TrendData {
  date: string;
  reports: number;
  verified: number;
  rejected: number;
  misinformation: number;
  hateSpeech: number;
}

export interface ClassificationMetrics {
  totalClassifications: number;
  accuracy: number;
  byCategory: Record<string, {
    total: number;
    correct: number;
    accuracy: number;
  }>;
  avgConfidence: number;
  processingTime: {
    avg: number;
    p50: number;
    p90: number;
    p99: number;
  };
}

export interface RealTimeMetrics {
  activeUsers: number;
  reportsPerMinute: number;
  pendingQueue: number;
  systemHealth: {
    api: 'healthy' | 'degraded' | 'down';
    database: 'healthy' | 'degraded' | 'down';
    nlp: 'healthy' | 'degraded' | 'down';
    cache: 'healthy' | 'degraded' | 'down';
  };
}

// ============================================================================
// Analytics Service
// ============================================================================

class AnalyticsService {
  /**
   * Get dashboard statistics
   */
  async getDashboardStats(params?: {
    dateFrom?: string;
    dateTo?: string;
    region?: string;
  }): Promise<{ success: boolean; data: DashboardStats }> {
    const response = await apiClient.get('/analytics/dashboard', { params });
    return response.data;
  }

  /**
   * Get report trends over time
   */
  async getReportTrends(options?: {
    period?: 'day' | 'week' | 'month' | 'year' | '7days' | '30days' | '90days' | '1year';
    dateFrom?: string;
    dateTo?: string;
  }): Promise<{ success: boolean; data: TrendData[] }> {
    const response = await apiClient.get('/analytics/trends', { params: options });
    return response.data;
  }

  /**
   * Get classification metrics
   */
  async getClassificationMetrics(params?: {
    dateFrom?: string;
    dateTo?: string;
  }): Promise<{ success: boolean; data: ClassificationMetrics }> {
    const response = await apiClient.get('/analytics/metrics', { params });
    return response.data;
  }

  /**
   * Get category distribution
   */
  async getCategoryDistribution(params?: {
    dateFrom?: string;
    dateTo?: string;
  }): Promise<{ success: boolean; data: Record<string, number> }> {
    const response = await apiClient.get('/analytics/categories', { params });
    return response.data;
  }

  /**
   * Get user activity analytics
   */
  async getUserActivity(params?: {
    userId?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<{ success: boolean; data: any }> {
    const response = await apiClient.get('/analytics/users', { params });
    return response.data;
  }

  /**
   * Get geographic distribution
   */
  async getGeographicDistribution(): Promise<{ success: boolean; data: Record<string, number> }> {
    const response = await apiClient.get('/analytics/geographic');
    return response.data;
  }

  /**
   * Get platform distribution
   */
  async getPlatformDistribution(): Promise<{ success: boolean; data: Record<string, number> }> {
    const response = await apiClient.get('/analytics/platforms');
    return response.data;
  }

  /**
   * Export analytics data
   */
  async exportAnalytics(options: {
    type: 'dashboard' | 'trends' | 'metrics' | 'full';
    format: 'csv' | 'json' | 'pdf';
    dateFrom?: string;
    dateTo?: string;
  }): Promise<Blob> {
    const response = await apiClient.get('/analytics/export', {
      params: options,
      responseType: 'blob',
    });
    return response.data;
  }

  /**
   * Subscribe to real-time dashboard updates
   */
  subscribeToRealtimeStats(callback: (stats: Partial<DashboardStats>) => void): () => void {
    const handleStatsUpdate = (data: any) => {
      callback(data);
    };

    socketService.subscribe('analytics:update', handleStatsUpdate);
    socketService.subscribe('stats:update', handleStatsUpdate);

    return () => {
      socketService.unsubscribe('analytics:update', handleStatsUpdate);
      socketService.unsubscribe('stats:update', handleStatsUpdate);
    };
  }

  /**
   * Subscribe to activity feed
   */
  subscribeToActivityFeed(callback: (activity: any) => void): () => void {
    const handleActivity = (data: any) => {
      callback(data);
    };

    socketService.subscribe('activity:new', handleActivity);
    socketService.subscribe('report:new', handleActivity);
    socketService.subscribe('report:classified', handleActivity);
    socketService.subscribe('report:verified', handleActivity);

    return () => {
      socketService.unsubscribe('activity:new', handleActivity);
      socketService.unsubscribe('report:new', handleActivity);
      socketService.unsubscribe('report:classified', handleActivity);
      socketService.unsubscribe('report:verified', handleActivity);
    };
  }

  /**
   * Get real-time system metrics
   */
  async getRealTimeMetrics(): Promise<{ success: boolean; data: RealTimeMetrics }> {
    const response = await apiClient.get('/analytics/realtime');
    return response.data;
  }

  /**
   * Get comparison data between periods
   */
  async getComparisonData(options: {
    currentPeriod: { from: string; to: string };
    previousPeriod: { from: string; to: string };
    metrics: string[];
  }): Promise<{ success: boolean; data: any }> {
    const response = await apiClient.post('/analytics/compare', options);
    return response.data;
  }
}

// Export singleton instance
export const analyticsService = new AnalyticsService();

// Legacy exports for backward compatibility
export const getDashboardStats = (params?: any) => analyticsService.getDashboardStats(params);
export const getReportTrends = (period?: string) => analyticsService.getReportTrends({ period: period as any });
export const getClassificationMetrics = () => analyticsService.getClassificationMetrics();

export default analyticsService;