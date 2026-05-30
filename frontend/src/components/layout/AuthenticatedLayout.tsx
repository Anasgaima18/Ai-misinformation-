import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import AppShell from './AppShell';
import { Navbar } from '../Navigation';
import PageState from '../ui/PageState';
import Footer from './Footer';
import { RootState } from '../../redux/store';

export default function AuthenticatedLayout() {
  const { isAuthenticated, status } = useSelector((state: RootState) => state.auth);

  if (status === 'loading' || status === 'idle') {
    return <PageState variant="loading" message="Preparing workspace" fullscreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <AppShell>
      <Navbar />
      <main className="pb-12 min-h-[calc(100vh-16rem)]">
        <Outlet />
      </main>
      <Footer />
    </AppShell>
  );
}
