import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import authService, { User, LoginResponse, RegisterData } from '../../services/authService';
import { TokenManager } from '../../services/api';
import { socketService } from '../../services/socketService';

// ============================================================================
// Types
// ============================================================================

export type { User };

export interface Session {
  id: string;
  deviceId: string;
  deviceInfo: {
    browser: string;
    os: string;
    device: string;
  };
  ipAddress: string;
  location?: {
    city?: string;
    country?: string;
  };
  lastActivity: string;
  createdAt: string;
  current: boolean;
}

export type AuthStatus = 
  | 'idle'
  | 'loading'
  | 'authenticated'
  | 'unauthenticated'
  | 'mfa_required'
  | 'email_verification_required';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  status: AuthStatus;
  loading: boolean;
  error: string | null;
  
  // MFA State
  mfaRequired: boolean;
  mfaToken: string | null;
  
  // Email Verification
  emailVerificationRequired: boolean;
  
  // Sessions
  sessions: Session[];
  sessionsLoading: boolean;
  
  // Password Reset
  passwordResetSent: boolean;
  passwordResetSuccess: boolean;
}

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  status: 'idle',
  loading: false,
  error: null,
  
  mfaRequired: false,
  mfaToken: null,
  
  emailVerificationRequired: false,
  
  sessions: [],
  sessionsLoading: false,
  
  passwordResetSent: false,
  passwordResetSuccess: false,
};

// ============================================================================
// Async Thunks
// ============================================================================

export const login = createAsyncThunk(
  'auth/login',
  async ({ email, password }: { email: string; password: string }, { rejectWithValue }) => {
    try {
      const response = await authService.login(email, password);
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Login failed';
      return rejectWithValue(message);
    }
  }
);

export const verifyMFA = createAsyncThunk(
  'auth/verifyMFA',
  async ({ mfaToken, code }: { mfaToken: string; code: string }, { rejectWithValue }) => {
    try {
      const response = await authService.verifyMFA(mfaToken, code);
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'MFA verification failed';
      return rejectWithValue(message);
    }
  }
);

export const register = createAsyncThunk(
  'auth/register',
  async (userData: RegisterData, { rejectWithValue }) => {
    try {
      const response = await authService.register(userData);
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Registration failed';
      return rejectWithValue(message);
    }
  }
);

export const getProfile = createAsyncThunk(
  'auth/getProfile',
  async (_, { rejectWithValue }) => {
    try {
      const response = await authService.getProfile();
      return response.data;
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to fetch profile';
      return rejectWithValue(message);
    }
  }
);

export const updateProfile = createAsyncThunk(
  'auth/updateProfile',
  async (data: Partial<User['profile']>, { rejectWithValue }) => {
    try {
      const response = await authService.updateProfile(data);
      return response.data;
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to update profile';
      return rejectWithValue(message);
    }
  }
);

export const changePassword = createAsyncThunk(
  'auth/changePassword',
  async ({ currentPassword, newPassword }: { currentPassword: string; newPassword: string }, { rejectWithValue }) => {
    try {
      const response = await authService.changePassword(currentPassword, newPassword);
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to change password';
      return rejectWithValue(message);
    }
  }
);

export const forgotPassword = createAsyncThunk(
  'auth/forgotPassword',
  async (email: string, { rejectWithValue }) => {
    try {
      const response = await authService.forgotPassword(email);
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to send reset email';
      return rejectWithValue(message);
    }
  }
);

export const resetPassword = createAsyncThunk(
  'auth/resetPassword',
  async ({ token, password }: { token: string; password: string }, { rejectWithValue }) => {
    try {
      const response = await authService.resetPassword(token, password);
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to reset password';
      return rejectWithValue(message);
    }
  }
);

export const verifyEmail = createAsyncThunk(
  'auth/verifyEmail',
  async (token: string, { rejectWithValue }) => {
    try {
      const response = await authService.verifyEmail(token);
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Email verification failed';
      return rejectWithValue(message);
    }
  }
);

export const getSessions = createAsyncThunk(
  'auth/getSessions',
  async (_, { rejectWithValue }) => {
    try {
      const response = await authService.getSessions();
      return response.data.sessions;
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to fetch sessions';
      return rejectWithValue(message);
    }
  }
);

export const revokeSession = createAsyncThunk(
  'auth/revokeSession',
  async (sessionId: string, { rejectWithValue }) => {
    try {
      await authService.revokeSession(sessionId);
      return sessionId;
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to revoke session';
      return rejectWithValue(message);
    }
  }
);

export const logoutUser = createAsyncThunk(
  'auth/logout',
  async (allDevices: boolean = false) => {
    try {
      await authService.logout(allDevices);
      return true;
    } catch {
      // Still logout locally even if server fails
      TokenManager.clearTokens();
      socketService.disconnect();
      return true;
    }
  }
);

export const initializeAuth = createAsyncThunk(
  'auth/initialize',
  async () => {
    try {
      // Check if we have a valid token
      if (!TokenManager.isAuthenticated()) {
        return { initialized: true, authenticated: false };
      }

      // Try to get profile to validate token
      const response = await authService.getProfile();
      
      // Reconnect socket
      const token = TokenManager.getAccessToken();
      if (token) {
        socketService.connect(token);
      }
      
      return { 
        initialized: true, 
        authenticated: true, 
        user: response.data 
      };
    } catch (error: any) {
      // Token invalid, clear it
      TokenManager.clearTokens();
      return { initialized: true, authenticated: false };
    }
  }
);

// ============================================================================
// Slice
// ============================================================================

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearMFA: (state) => {
      state.mfaRequired = false;
      state.mfaToken = null;
    },
    clearPasswordReset: (state) => {
      state.passwordResetSent = false;
      state.passwordResetSuccess = false;
    },
    setUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
    },
    resetAuthState: () => initialState,
  },
  extraReducers: (builder) => {
    // ========================================================================
    // Initialize Auth
    // ========================================================================
    builder.addCase(initializeAuth.fulfilled, (state, action) => {
      if (action.payload.authenticated && action.payload.user) {
        state.isAuthenticated = true;
        state.status = 'authenticated';
        state.user = action.payload.user;
      } else {
        state.status = 'unauthenticated';
      }
    });

    // ========================================================================
    // Login
    // ========================================================================
    builder.addCase(login.pending, (state) => {
      state.loading = true;
      state.status = 'loading';
      state.error = null;
    });
    builder.addCase(login.fulfilled, (state, action: PayloadAction<LoginResponse>) => {
      state.loading = false;
      
      if (action.payload.data.requiresMFA) {
        state.status = 'mfa_required';
        state.mfaRequired = true;
        state.mfaToken = action.payload.data.mfaToken || null;
      } else {
        state.status = 'authenticated';
        state.isAuthenticated = true;
        state.user = action.payload.data.user;
        state.mfaRequired = false;
        state.mfaToken = null;
        
        // Check email verification
        if (action.payload.data.user?.emailVerification?.isVerified === false) {
          state.emailVerificationRequired = true;
        }
      }
    });
    builder.addCase(login.rejected, (state, action) => {
      state.loading = false;
      state.status = 'unauthenticated';
      state.error = action.payload as string;
    });

    // ========================================================================
    // Verify MFA
    // ========================================================================
    builder.addCase(verifyMFA.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(verifyMFA.fulfilled, (state, action: PayloadAction<LoginResponse>) => {
      state.loading = false;
      state.status = 'authenticated';
      state.isAuthenticated = true;
      state.user = action.payload.data.user;
      state.mfaRequired = false;
      state.mfaToken = null;
    });
    builder.addCase(verifyMFA.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload as string;
    });

    // ========================================================================
    // Register
    // ========================================================================
    builder.addCase(register.pending, (state) => {
      state.loading = true;
      state.status = 'loading';
      state.error = null;
    });
    builder.addCase(register.fulfilled, (state, action: PayloadAction<LoginResponse>) => {
      state.loading = false;
      state.status = 'authenticated';
      state.isAuthenticated = true;
      state.user = action.payload.data.user;
      
      // New users typically need email verification
      if (action.payload.data.user?.emailVerification?.isVerified === false) {
        state.emailVerificationRequired = true;
      }
    });
    builder.addCase(register.rejected, (state, action) => {
      state.loading = false;
      state.status = 'unauthenticated';
      state.error = action.payload as string;
    });

    // ========================================================================
    // Get Profile
    // ========================================================================
    builder.addCase(getProfile.fulfilled, (state, action: PayloadAction<User>) => {
      state.user = action.payload;
    });

    // ========================================================================
    // Update Profile
    // ========================================================================
    builder.addCase(updateProfile.fulfilled, (state, action: PayloadAction<User>) => {
      state.user = action.payload;
    });

    // ========================================================================
    // Forgot Password
    // ========================================================================
    builder.addCase(forgotPassword.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(forgotPassword.fulfilled, (state) => {
      state.loading = false;
      state.passwordResetSent = true;
    });
    builder.addCase(forgotPassword.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload as string;
    });

    // ========================================================================
    // Reset Password
    // ========================================================================
    builder.addCase(resetPassword.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(resetPassword.fulfilled, (state) => {
      state.loading = false;
      state.passwordResetSuccess = true;
    });
    builder.addCase(resetPassword.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload as string;
    });

    // ========================================================================
    // Verify Email
    // ========================================================================
    builder.addCase(verifyEmail.fulfilled, (state) => {
      state.emailVerificationRequired = false;
      if (state.user) {
        state.user = {
          ...state.user,
          emailVerification: { isVerified: true },
        };
      }
    });

    // ========================================================================
    // Get Sessions
    // ========================================================================
    builder.addCase(getSessions.pending, (state) => {
      state.sessionsLoading = true;
    });
    builder.addCase(getSessions.fulfilled, (state, action: PayloadAction<Session[]>) => {
      state.sessionsLoading = false;
      state.sessions = action.payload;
    });
    builder.addCase(getSessions.rejected, (state) => {
      state.sessionsLoading = false;
    });

    // ========================================================================
    // Revoke Session
    // ========================================================================
    builder.addCase(revokeSession.fulfilled, (state, action: PayloadAction<string>) => {
      state.sessions = state.sessions.filter(s => s.id !== action.payload);
    });

    // ========================================================================
    // Logout
    // ========================================================================
    builder.addCase(logoutUser.fulfilled, () => {
      return { ...initialState, status: 'unauthenticated' as AuthStatus };
    });
  },
});

export const { clearError, clearMFA, clearPasswordReset, setUser, resetAuthState } = authSlice.actions;
export default authSlice.reducer;
