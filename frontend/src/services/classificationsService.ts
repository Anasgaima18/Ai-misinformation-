import apiClient from './api';

export interface Classification {
  _id: string;
  classificationId: string;
  relatedReport: any;
  contentAnalyzed: {
    type: string;
    tweetId?: string;
    content?: string;
    metadata?: any;
  };
  nlpAnalysis?: any;
  automatedClassification: {
    primaryCategory: string;
    subCategories?: string[];
    riskLevel: string;
    automatedConfidence: number;
  };
  humanReview?: {
    reviewedBy?: any;
    reviewDecision?: string;
    finalClassification?: {
      category: string;
      riskLevel: string;
      reasoning?: string;
    };
    reviewNotes?: string;
    reviewedAt?: string;
    timeSpentMinutes?: number;
  };
  createdAt: string;
  updatedAt: string;
}

class ClassificationsService {
  async getClassifications(params?: any) {
    const response = await apiClient.get('/classifications', { params });
    return response.data;
  }

  async getClassificationById(id: string) {
    const response = await apiClient.get(`/classifications/${id}`);
    return response.data;
  }

  async submitReview(id: string, reviewData: any) {
    const response = await apiClient.post(`/classifications/${id}/review`, reviewData);
    return response.data;
  }

  async assignReviewer(id: string, reviewerId?: string) {
    const response = await apiClient.post(`/classifications/${id}/assign`, { reviewerId });
    return response.data;
  }

  async getPendingReviews(params?: any) {
    const response = await apiClient.get('/classifications/pending', { params });
    return response.data;
  }

  async getMyAssignedReviews(params?: any) {
    const response = await apiClient.get('/classifications/my-assignments', { params });
    return response.data;
  }
}

export const classificationsService = new ClassificationsService();
export default classificationsService;
