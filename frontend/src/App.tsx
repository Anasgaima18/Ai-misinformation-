import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import AuthenticatedLayout from './components/layout/AuthenticatedLayout';
import LandingPage from './pages/LandingPage/LandingPage';
import DashboardPage from './pages/DashboardPage/DashboardPage';
import ReportsPage from './pages/ReportsPage/ReportsPage';
import ReportDetailPage from './pages/ReportsPage/ReportDetailPage';
import AnalyticsPage from './pages/AnalyticsPage/AnalyticsPage';
import ClassificationsPage from './pages/ClassificationsPage/ClassificationsPage';
import UsersPage from './pages/UsersPage/UsersPage';
import AuthPage from './pages/AuthPage/AuthPage';
import PageState from './components/ui/PageState';
import AnimatedPage from './components/layout/AnimatedPage';
import { initializeAuth } from './redux/slices/authSlice';
import { socketService } from './services/socketService';
import { AppDispatch, RootState } from './redux/store';

function App() {
  const dispatch = useDispatch<AppDispatch>();
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const [initialized, setInitialized] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const init = async () => {
      await dispatch(initializeAuth());
      setInitialized(true);
    };
    init();
  }, [dispatch]);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      return undefined;
    }

    const handleNotification = (data: unknown) => {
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
  }, [isAuthenticated, user]);

  if (!initialized) {
    return <PageState variant="loading" message="Preparing workspace" fullscreen />;
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-background text-foreground">
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<AnimatedPage><LandingPage /></AnimatedPage>} />
            <Route path="/auth" element={<AnimatedPage><AuthPage /></AnimatedPage>} />
            <Route element={<AuthenticatedLayout />}>
              <Route path="/dashboard" element={<AnimatedPage><DashboardPage /></AnimatedPage>} />
              <Route path="/reports" element={<AnimatedPage><ReportsPage /></AnimatedPage>} />
              <Route path="/reports/:reportId" element={<AnimatedPage><ReportDetailPage /></AnimatedPage>} />
              <Route path="/analytics" element={<AnimatedPage><AnalyticsPage /></AnimatedPage>} />
              <Route path="/classifications" element={<AnimatedPage><ClassificationsPage /></AnimatedPage>} />
              <Route path="/users" element={<AnimatedPage><UsersPage /></AnimatedPage>} />
            </Route>
            <Route path="*" element={<Navigate to={isAuthenticated ? '/dashboard' : '/'} replace />} />
          </Routes>
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

export default App;


