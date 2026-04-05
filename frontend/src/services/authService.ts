import apiClient, { TokenManager } from './api';
import { socketService } from './socketService';

// Types
export interface User {
  id: string;
  _id: string;
  username: string;
  email: string;
  userType: 'citizen' | 'journalist' | 'government' | 'reviewer' | 'admin';
  profile: {
    firstName?: string;
    lastName?: string;
    displayName?: string;
    organization?: string;
    avatar?: string;
    location?: {
      state?: string;
      city?: string;
    };
  };
  permissions: string[];
  emailVerification?: {
    isVerified: boolean;
  };
  createdAt: string;
  fullName?: string;
}

export interface LoginResponse {
  success: boolean;
  data: {
    user: User;
    accessToken: string;
    refreshToken?: string;
    expiresIn: number;
    requiresMFA?: boolean;
    mfaToken?: string;
  };
  message: string;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
  userType?: string;
  profile?: {
    firstName?: string;
    lastName?: string;
    organization?: string;
  };
}

// Auth Service
class AuthService {
  /**
   * Login user
   */
  async login(email: string, password: string): Promise<LoginResponse> {
    const response = await apiClient.post<LoginResponse>('/auth/login', { 
      email, 
      password 
    });

    const { data } = response.data;

    // Handle MFA requirement
    if (data.requiresMFA) {
      return response.data;
    }

    // Store tokens
    if (data.accessToken) {
      TokenManager.setAccessToken(data.accessToken, data.expiresIn);
    }
    if (data.refreshToken) {
      TokenManager.setRefreshToken(data.refreshToken);
    }

    // Connect to WebSocket with auth
    socketService.connect(data.accessToken);

    return response.data;
  }

  /**
   * Verify MFA code
   */
  async verifyMFA(mfaToken: string, code: string): Promise<LoginResponse> {
    const response = await apiClient.post<LoginResponse>('/auth/verify-mfa', {
      mfaToken,
      code,
    });

    const { data } = response.data;

    // Store tokens
    if (data.accessToken) {
      TokenManager.setAccessToken(data.accessToken, data.expiresIn);
    }
    if (data.refreshToken) {
      TokenManager.setRefreshToken(data.refreshToken);
    }

    // Connect to WebSocket
    socketService.connect(data.accessToken);

    return response.data;
  }

  /**
   * Register new user
   */
  async register(userData: RegisterData): Promise<LoginResponse> {
    const response = await apiClient.post<LoginResponse>('/auth/register', userData);

    const { data } = response.data;

    // Store tokens
    if (data.accessToken) {
      TokenManager.setAccessToken(data.accessToken, data.expiresIn);
    }
    if (data.refreshToken) {
      TokenManager.setRefreshToken(data.refreshToken);
    }

    // Connect to WebSocket
    socketService.connect(data.accessToken);

    return response.data;
  }

  /**
   * Logout user
   */
  async logout(allDevices = false): Promise<void> {
    try {
      await apiClient.post('/auth/logout', { allDevices });
    } catch (error) {
      // Continue with local logout even if server request fails
      console.error('Logout request failed:', error);
    }

    // Clear local tokens
    TokenManager.clearTokens();

    // Disconnect WebSocket
    socketService.disconnect();
  }

  /**
   * Get current user profile
   */
  async getProfile(): Promise<{ success: boolean; data: User }> {
    const response = await apiClient.get('/auth/profile');
    return response.data;
  }

  /**
   * Update user profile
   */
  async updateProfile(data: Partial<User['profile']>): Promise<{ success: boolean; data: User }> {
    const response = await apiClient.patch('/auth/profile', { profile: data });
    return response.data;
  }

  /**
   * Change password
   */
  async changePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.post('/auth/change-password', {
      currentPassword,
      newPassword,
    });
    return response.data;
  }

  /**
   * Request password reset
   */
  async forgotPassword(email: string): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.post('/auth/forgot-password', { email });
    return response.data;
  }

  /**
   * Reset password with token
   */
  async resetPassword(token: string, password: string): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.post('/auth/reset-password', { token, password });
    return response.data;
  }

  /**
   * Verify email
   */
  async verifyEmail(token: string): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.get(`/auth/verify-email/${token}`);
    return response.data;
  }

  /**
   * Refresh access token
   */
  async refreshToken(): Promise<{ accessToken: string; expiresIn: number }> {
    const refreshToken = TokenManager.getRefreshToken();
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    const response = await apiClient.post('/auth/refresh', { refreshToken });
    const { accessToken, expiresIn } = response.data.data;

    TokenManager.setAccessToken(accessToken, expiresIn);
    return { accessToken, expiresIn };
  }

  /**
   * Get active sessions
   */
  async getSessions(): Promise<{ success: boolean; data: { sessions: any[] } }> {
    const response = await apiClient.get('/auth/sessions');
    return response.data;
  }

  /**
   * Revoke a session
   */
  async revokeSession(sessionId: string): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.delete(`/auth/sessions/${sessionId}`);
    return response.data;
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return TokenManager.isAuthenticated();
  }

  /**
   * Get current access token
   */
  getToken(): string | null {
    return TokenManager.getAccessToken();
  }
}

// Export singleton instance
export const authService = new AuthService();

// Legacy exports for backward compatibility
export const login = (email: string, password: string) => authService.login(email, password);
export const register = (userData: RegisterData) => authService.register(userData);
export const getProfile = () => authService.getProfile();
export const updateProfile = (data: Partial<User['profile']>) => authService.updateProfile(data);
export const logout = () => authService.logout();

export default authService;
