import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { login, verifyMFA, clearError, forgotPassword, clearPasswordReset } from '../../redux/slices/authSlice';
import { AppDispatch, RootState } from '../../redux/store';
import toast from 'react-hot-toast';

interface LoginFormProps {
  onSuccess?: () => void;
  onToggleMode?: () => void;
}

export default function LoginForm({ onSuccess, onToggleMode }: LoginFormProps) {
  const dispatch = useDispatch<AppDispatch>();
  const { loading, error, mfaRequired, mfaToken, passwordResetSent, status } = useSelector(
    (state: RootState) => state.auth
  );

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [mfaCode, setMfaCode] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');

  // Handle successful login
  useEffect(() => {
    if (status === 'authenticated') {
      toast.success('Login successful!');
      onSuccess?.();
    }
  }, [status, onSuccess]);

  // Handle errors
  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearError());
    }
  }, [error, dispatch]);

  // Handle password reset sent
  useEffect(() => {
    if (passwordResetSent) {
      toast.success('Password reset email sent! Check your inbox.');
      setShowForgotPassword(false);
      dispatch(clearPasswordReset());
    }
  }, [passwordResetSent, dispatch]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    dispatch(login(formData));
  };

  const handleMFASubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaToken) return;
    dispatch(verifyMFA({ mfaToken, code: mfaCode }));
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail) {
      toast.error('Please enter your email');
      return;
    }
    dispatch(forgotPassword(resetEmail));
  };

  // Forgot Password Form
  if (showForgotPassword) {
    return (
      <form onSubmit={handleForgotPassword} className="space-y-4">
        <div className="text-center mb-6">
          <h3 className="text-xl font-bold text-gray-800">Reset Password</h3>
          <p className="text-gray-600 text-sm mt-2">
            Enter your email and we'll send you a reset link
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
          <input
            type="email"
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="your@email.com"
            required
          />
        </div>

        <button
          type="submit"
          className="w-full py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          disabled={loading}
        >
          {loading ? 'Sending...' : 'Send Reset Link'}
        </button>

        <button
          type="button"
          onClick={() => setShowForgotPassword(false)}
          className="w-full text-center text-blue-600 hover:text-blue-700 font-medium text-sm"
        >
          Back to Login
        </button>
      </form>
    );
  }

  // MFA Verification Form
  if (mfaRequired) {
    return (
      <form onSubmit={handleMFASubmit} className="space-y-4">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-gray-800">Two-Factor Authentication</h3>
          <p className="text-gray-600 text-sm mt-2">
            Enter the 6-digit code from your authenticator app
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Verification Code</label>
          <input
            type="text"
            value={mfaCode}
            onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="w-full px-4 py-3 text-center text-2xl tracking-widest border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="000000"
            maxLength={6}
            required
            autoFocus
          />
        </div>

        <button
          type="submit"
          className="w-full py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          disabled={loading || mfaCode.length !== 6}
        >
          {loading ? 'Verifying...' : 'Verify'}
        </button>

        <p className="text-center text-sm text-gray-500">
          Lost your authenticator? Use a backup code
        </p>
      </form>
    );
  }

  // Login Form
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
        <input
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="your@email.com"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
        <input
          type="password"
          name="password"
          value={formData.password}
          onChange={handleChange}
          className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="••••••••"
          required
        />
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setShowForgotPassword(true)}
          className="text-sm text-blue-600 hover:text-blue-700"
        >
          Forgot password?
        </button>
      </div>

      <button
        type="submit"
        className="w-full py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
        disabled={loading}
      >
        {loading ? 'Signing in...' : 'Sign In'}
      </button>

      {onToggleMode && (
        <div className="text-center mt-4">
          <button
            type="button"
            onClick={onToggleMode}
            className="text-blue-600 hover:text-blue-700 font-medium text-sm"
          >
            Don't have an account? Sign up
          </button>
        </div>
      )}
    </form>
  );
}
