import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { RootState } from '../../redux/store';
import LoginForm from '../../components/UserAuth/LoginForm';
import RegisterForm from '../../components/UserAuth/RegisterForm';
import SpotlightCard from '../../components/reactbits/SpotlightCard';
import Aurora from '../../components/reactbits/Aurora';

export default function AuthPage() {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const navigate = useNavigate();
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate]);

  if (isAuthenticated) {
    return null;
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-white px-4 py-12 sm:px-6 lg:px-8">
      {/* Background Aurora */}
      <div className="pointer-events-none absolute inset-0 z-0 opacity-40">
        <Aurora
          colorStops={['#3B82F6', '#60A5FA', '#F97316']}
          amplitude={1.2}
          blend={0.6}
          speed={1.0}
        />
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* Branding header */}
        <div className="flex flex-col items-center mb-8">
          <Link to="/" className="flex items-center gap-3">
            <span className="liquid-glass-nav-button flex size-10 items-center justify-center rounded-2xl font-mono text-xs font-medium text-foreground">
              MR
            </span>
            <span className="font-brand text-xl font-bold tracking-tight text-foreground">
              Misinformation Reviewer
            </span>
          </Link>
        </div>

        <SpotlightCard className="p-8 backdrop-blur-xl" spotlightColor="rgba(0, 132, 255, 0.12)">
          <div className="mb-6 text-center">
            <p className="section-kicker">{isLoginMode ? 'Sign in' : 'Create account'}</p>
            <h2 className="font-brand mt-2 text-2xl font-bold text-[#101010] leading-snug">
              {isLoginMode ? 'Return to the review desk' : 'Join the review network'}
            </h2>
          </div>

          {isLoginMode ? (
            <LoginForm
              onSuccess={() => navigate('/dashboard')}
              onToggleMode={() => setIsLoginMode(false)}
            />
          ) : (
            <RegisterForm
              onSuccess={() => navigate('/dashboard')}
              onToggleMode={() => setIsLoginMode(true)}
            />
          )}
        </SpotlightCard>
      </div>
    </div>
  );
}
