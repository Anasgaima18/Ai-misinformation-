import apiClient from './api';

export interface UserProfile {
  firstName?: string;
  lastName?: string;
}

export interface User {
  _id: string;
  username: string;
  email: string;
  userType: 'citizen' | 'journalist' | 'reviewer' | 'government';
  permissions: string[];
  isActive: boolean;
  profile?: UserProfile;
  createdAt: string;
  updatedAt: string;
  activity?: {
    lastActive?: string;
  };
}

class UsersService {
  async getUsers(params?: any) {
    const response = await apiClient.get('/users', { params });
    return response.data;
  }

  async getUserById(id: string) {
    const response = await apiClient.get(`/users/${id}`);
    return response.data;
  }

  async updateUser(id: string, data: Partial<User>) {
    const response = await apiClient.put(`/users/${id}`, data);
    return response.data;
  }

  async deactivateUser(id: string) {
    const response = await apiClient.post(`/users/${id}/deactivate`);
    return response.data;
  }

  async activateUser(id: string) {
    const response = await apiClient.post(`/users/${id}/activate`);
    return response.data;
  }
}

export const usersService = new UsersService();
export default usersService;
