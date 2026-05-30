import apiClient from './api';
import { socketService } from './socketService';

// ============================================================================
// Types
// ============================================================================

export interface Report {
  _id: string;
  reportId: string;
  title: string;
  content: {
    text: string;
    url?: string;
    mediaUrls?: string[];
    platform?: string;
    originalAuthor?: string;
    contentDate?: string;
    screenshots?: string[];
  };
  status: 'pending' | 'in_review' | 'classified' | 'verified' | 'rejected';
  priority: 'low' | 'medium' | 'high' | 'critical';
  category?: string;
  submitter: {
    userId?: string;
    userType: string;
    anonymous: boolean;
  };
  classification?: {
    type: string;
    confidence: number;
    classifiedBy?: string;
    classifiedAt?: string;
  };
  nlpAnalysis?: {
    sentiment: {
      score: number;
      label: string;
      confidence: number;
    };
    toxicity?: {
      score: number;
      categories: Record<string, number>;
    };
    entities?: Array<{
      text: string;
      type: string;
      confidence: number;
    }>;
    keywords?: string[];
    language?: string;
  };
  riskScore?: number;
  metadata?: {
    source?: string;
    language?: string;
    region?: string;
    viralPotential?: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface CreateReportData {
  targetAccount: {
    twitterHandle: string;
    twitterUserId?: string;
  };
  reportDetails: {
    category: string;
    description: string;
    urgencyLevel?: 'low' | 'medium' | 'high' | 'critical';
    evidence?: Array<{
      type: 'tweet' | 'image' | 'video' | 'link' | 'document';
      url?: string;
      description?: string;
    }>;
  };
  geolocation?: {
    state?: 'Telangana' | 'Andhra Pradesh';
    city?: string;
  };
}

export interface ReportFilters {
  page?: number;
  limit?: number;
  status?: string;
  priority?: string;
  category?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
    hasMore: boolean;
  };
}

// ============================================================================
// Reports Service
// ============================================================================

class ReportsService {
  /**
   * Get paginated reports
   */
  async getReports(filters?: ReportFilters): Promise<PaginatedResponse<Report>> {
    const response = await apiClient.get('/reports', { params: filters });
    return response.data;
  }

  /**
   * Get single report by ID
   */
  async getReportById(id: string): Promise<{ success: boolean; data: Report }> {
    const response = await apiClient.get(`/reports/${id}`);
    
    // Join the report room for real-time updates
    socketService.joinReportRoom(id);
    
    return response.data;
  }

  /**
   * Get current user's reports
   */
  async getMyReports(filters?: ReportFilters): Promise<PaginatedResponse<Report>> {
    const response = await apiClient.get('/reports/my-reports', { params: filters });
    return response.data;
  }

  /**
   * Create a new report
   */
  async createReport(data: CreateReportData): Promise<{ success: boolean; data: Report }> {
    const response = await apiClient.post('/reports', data);
    return response.data;
  }

  /**
   * Update a report
   */
  async updateReport(id: string, data: Partial<Report>): Promise<{ success: boolean; data: Report }> {
    const response = await apiClient.patch(`/reports/${id}`, data);
    return response.data;
  }

  /**
   * Delete a report
   */
  async deleteReport(id: string): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.delete(`/reports/${id}`);
    
    // Leave the report room
    socketService.leaveReportRoom(id);
    
    return response.data;
  }

  /**
   * Classify a report
   */
  async classifyReport(
    id: string,
    classification: { type: string; confidence?: number; notes?: string }
  ): Promise<{ success: boolean; data: Report }> {
    const response = await apiClient.post(`/reports/${id}/classify`, classification);
    return response.data;
  }

  /**
   * Verify a report classification
   */
  async verifyReport(
    id: string,
    verification: { verified: boolean; notes?: string }
  ): Promise<{ success: boolean; data: Report }> {
    const response = await apiClient.post(`/reports/${id}/verify`, verification);
    return response.data;
  }

  /**
   * Add a comment to a report
   */
  async addComment(id: string, comment: string): Promise<{ success: boolean; data: any }> {
    const response = await apiClient.post(`/reports/${id}/comments`, { content: comment });
    return response.data;
  }

  /**
   * Get report comments
   */
  async getComments(id: string): Promise<{ success: boolean; data: any[] }> {
    const response = await apiClient.get(`/reports/${id}/comments`);
    return response.data;
  }

  /**
   * Subscribe to real-time updates for a report
   */
  subscribeToReport(reportId: string, callback: (report: Report) => void): () => void {
    const handleUpdate = (data: { report: Report }) => {
      if (data.report._id === reportId || data.report.reportId === reportId) {
        callback(data.report);
      }
    };

    socketService.subscribe('report:updated', handleUpdate);
    socketService.subscribe('report:classified', handleUpdate);
    socketService.subscribe('report:verified', handleUpdate);

    // Return unsubscribe function
    return () => {
      socketService.unsubscribe('report:updated', handleUpdate);
      socketService.unsubscribe('report:classified', handleUpdate);
      socketService.unsubscribe('report:verified', handleUpdate);
    };
  }

  /**
   * Subscribe to new reports
   */
  subscribeToNewReports(callback: (report: Report) => void): () => void {
    const handleNew = (data: { report: Report }) => {
      callback(data.report);
    };

    socketService.subscribe('report:new', handleNew);

    return () => {
      socketService.unsubscribe('report:new', handleNew);
    };
  }

  /**
   * Get report statistics
   */
  async getStatistics(): Promise<{ success: boolean; data: any }> {
    const response = await apiClient.get('/reports/statistics');
    return response.data;
  }

  /**
   * Export reports
   */
  async exportReports(filters?: ReportFilters, format: 'csv' | 'json' = 'json'): Promise<Blob> {
    const response = await apiClient.get('/reports/export', {
      params: { ...filters, format },
      responseType: 'blob',
    });
    return response.data;
  }

  /**
   * Bulk update reports
   */
  async bulkUpdate(
    reportIds: string[],
    update: { status?: string; priority?: string; assignedTo?: string }
  ): Promise<{ success: boolean; data: { modified: number } }> {
    const response = await apiClient.post('/reports/bulk-update', {
      reportIds,
      ...update,
    });
    return response.data;
  }

  /**
   * Update report status
   */
  async updateReportStatus(id: string, status: string): Promise<{ success: boolean; data: Report }> {
    const response = await apiClient.patch(`/reports/${id}/status`, { status });
    return response.data;
  }

  /**
   * Trigger manual NLP processing
   */
  async processReportNLP(id: string): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.post(`/reports/${id}/process`);
    return response.data;
  }
}

// Export singleton instance
export const reportsService = new ReportsService();

// Legacy exports for backward compatibility
export const getReports = (params?: ReportFilters) => reportsService.getReports(params);
export const createReport = (data: CreateReportData) => reportsService.createReport(data);
export const getReportById = (id: string) => reportsService.getReportById(id);
export const getMyReports = (params?: ReportFilters) => reportsService.getMyReports(params);
export const updateReportStatus = (id: string, status: string) => reportsService.updateReportStatus(id, status);
export const processReportNLP = (id: string) => reportsService.processReportNLP(id);

export default reportsService;