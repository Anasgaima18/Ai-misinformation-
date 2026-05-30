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
          <h3 className="font-display text-xl font-bold text-foreground">Reset Password</h3>
          <p className="text-muted-foreground text-sm mt-2 font-sans">
            Enter your email and we'll send you a reset link
          </p>
        </div>

        <div>
          <label className="field-label" htmlFor="reset-email">Email</label>
          <input
            id="reset-email"
            type="email"
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            className="field-input"
            placeholder="your@email.com"
            required
          />
        </div>

        <button
          type="submit"
          className="btn-primary w-full py-3 text-sm font-medium"
          disabled={loading}
        >
          {loading ? 'Sending...' : 'Send Reset Link'}
        </button>

        <button
          type="button"
          onClick={() => setShowForgotPassword(false)}
          className="w-full text-center text-primary hover:text-primary/80 font-medium text-sm mt-2"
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
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h3 className="font-display text-xl font-bold text-foreground">Two-Factor Authentication</h3>
          <p className="text-muted-foreground text-sm mt-2 font-sans">
            Enter the 6-digit code from your authenticator app
          </p>
        </div>

        <div>
          <label className="field-label text-center" htmlFor="mfa-code">Verification Code</label>
          <input
            id="mfa-code"
            type="text"
            value={mfaCode}
            onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="field-input text-center text-2xl tracking-widest font-mono"
            placeholder="000000"
            maxLength={6}
            required
            autoFocus
          />
        </div>

        <button
          type="submit"
          className="btn-primary w-full py-3 text-sm font-medium"
          disabled={loading || mfaCode.length !== 6}
        >
          {loading ? 'Verifying...' : 'Verify'}
        </button>

        <p className="text-center text-xs text-muted-foreground mt-4">
          Lost your authenticator? Use a backup code
        </p>
      </form>
    );
  }

  // Login Form
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="field-label" htmlFor="login-email">Email</label>
        <input
          id="login-email"
          type="email"
          name="email"
          autoComplete="email"
          value={formData.email}
          onChange={handleChange}
          className="field-input"
          placeholder="your@email.com"
          required
        />
      </div>

      <div>
        <label className="field-label" htmlFor="login-password">Password</label>
        <input
          id="login-password"
          type="password"
          name="password"
          autoComplete="current-password"
          value={formData.password}
          onChange={handleChange}
          className="field-input"
          placeholder="••••••••"
          required
        />
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setShowForgotPassword(true)}
          className="text-xs font-medium text-primary hover:text-primary/80 transition-colors"
        >
          Forgot password?
        </button>
      </div>

      <button
        type="submit"
        className="btn-primary w-full py-3 text-sm font-medium mt-2"
        disabled={loading}
      >
        {loading ? 'Signing in...' : 'Sign In'}
      </button>

      {onToggleMode && (
        <div className="text-center mt-4">
          <button
            type="button"
            onClick={onToggleMode}
            className="w-full text-center text-primary hover:text-primary/80 font-medium text-sm mt-2 transition-colors"
          >
            Don't have an account? Sign up
          </button>
        </div>
      )}
    </form>
  );
}
