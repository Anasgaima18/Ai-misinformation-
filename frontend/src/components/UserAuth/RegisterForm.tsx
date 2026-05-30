import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { register } from '../../redux/slices/authSlice';
import { AppDispatch } from '../../redux/store';
import toast from 'react-hot-toast';

interface RegisterFormProps {
  onSuccess?: () => void;
  onToggleMode?: () => void;
}

export default function RegisterForm({ onSuccess, onToggleMode }: RegisterFormProps) {
  const dispatch = useDispatch<AppDispatch>();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    userType: 'citizen',
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      const { confirmPassword, ...userData } = formData;
      await dispatch(register(userData)).unwrap();
      toast.success('Registration successful!');
      onSuccess?.();
    } catch (error: any) {
      toast.error(error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="field-label" htmlFor="register-username">Username</label>
        <input
          id="register-username"
          type="text"
          name="username"
          autoComplete="username"
          value={formData.username}
          onChange={handleChange}
          className="field-input"
          placeholder="johndoe"
          required
        />
      </div>

      <div>
        <label className="field-label" htmlFor="register-email">Email</label>
        <input
          id="register-email"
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
        <label className="field-label" htmlFor="register-usertype">User Type</label>
        <select
          id="register-usertype"
          name="userType"
          value={formData.userType}
          onChange={handleChange}
          className="field-input"
          required
        >
          <option value="citizen">Citizen</option>
          <option value="journalist">Journalist</option>
          <option value="government">Government</option>
          <option value="reviewer">Reviewer</option>
        </select>
      </div>

      <div>
        <label className="field-label" htmlFor="register-password">Password</label>
        <input
          id="register-password"
          type="password"
          name="password"
          autoComplete="new-password"
          value={formData.password}
          onChange={handleChange}
          className="field-input"
          placeholder="••••••••"
          required
        />
      </div>

      <div>
        <label className="field-label" htmlFor="register-confirm-password">Confirm Password</label>
        <input
          id="register-confirm-password"
          type="password"
          name="confirmPassword"
          autoComplete="new-password"
          value={formData.confirmPassword}
          onChange={handleChange}
          className="field-input"
          placeholder="••••••••"
          required
        />
      </div>

      <button
        type="submit"
        className="btn-primary w-full py-3 text-sm font-medium mt-2"
        disabled={loading}
      >
        {loading ? 'Creating account...' : 'Sign Up'}
      </button>

      {onToggleMode && (
        <div className="text-center mt-4">
          <button
            type="button"
            onClick={onToggleMode}
            className="w-full text-center text-primary hover:text-primary/80 font-medium text-sm mt-2 transition-colors"
          >
            Already have an account? Sign in
          </button>
        </div>
      )}
    </form>
  );
}
