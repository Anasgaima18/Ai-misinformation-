import { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import LandingPage from './pages/LandingPage/LandingPage';
import DashboardPage from './pages/DashboardPage/DashboardPage';
import ReportsPage from './pages/ReportsPage/ReportsPage';
import AnalyticsPage from './pages/AnalyticsPage/AnalyticsPage';
import { RootState, AppDispatch } from './redux/store';
import { Navbar } from './components/Navigation';
import { initializeAuth } from './redux/slices/authSlice';
import { socketService } from './services/socketService';

// Loading Spinner Component
const LoadingSpinner = () => (
  <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900">
    <div className="text-center">
      <div className="relative w-20 h-20 mx-auto mb-4">
        <div className="absolute inset-0 border-4 border-purple-500/30 rounded-full"></div>
        <div className="absolute inset-0 border-4 border-transparent border-t-purple-500 rounded-full animate-spin"></div>
      </div>
      <p className="text-white/70 text-lg">Loading...</p>
    </div>
  </div>
);

// Protected Route Component
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, status } = useSelector((state: RootState) => state.auth);

  if (status === 'loading' || status === 'idle') {
    return <LoadingSpinner />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

function App() {
  const dispatch = useDispatch<AppDispatch>();
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const [initialized, setInitialized] = useState(false);

  // Initialize authentication on app load
  useEffect(() => {
    const init = async () => {
      await dispatch(initializeAuth());
      setInitialized(true);
    };
    init();
  }, [dispatch]);

  // Setup socket event handlers for real-time updates
  useEffect(() => {
    if (isAuthenticated && user) {
      // Subscribe to user-specific events
      const handleNotification = (data: unknown) => {
        // Handle real-time notifications
        console.log('Notification received:', data);
      };

      const handleReportUpdate = (data: unknown) => {
        console.log('Report updated:', data);
      };

      socketService.subscribe('notification', handleNotification);
      socketService.subscribe('report:update', handleReportUpdate);

      return () => {
        socketService.unsubscribe('notification', handleNotification);
        socketService.unsubscribe('report:update', handleReportUpdate);
      };
    }
  }, [isAuthenticated, user]);

  // Show loading while initializing
  if (!initialized) {
    return <LoadingSpinner />;
  }

  return (
    <div className="min-h-screen text-white selection:bg-ios-blue selection:text-white">
      <Navbar />
      <main className="container mx-auto px-4 py-8">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports"
            element={
              <ProtectedRoute>
                <ReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/analytics"
            element={
              <ProtectedRoute>
                <AnalyticsPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
