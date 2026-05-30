import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Menu, X } from 'lucide-react';
import { AppDispatch, RootState } from '../../redux/store';
import { logoutUser } from '../../redux/slices/authSlice';
import toast from 'react-hot-toast';

const links = [
  { path: '/dashboard', label: 'Dashboard' },
  { path: '/reports', label: 'Reports' },
  { path: '/classifications', label: 'Classifications' },
  { path: '/analytics', label: 'Analytics' },
  { path: '/users', label: 'Users' },
];

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { user, isAuthenticated } = useSelector((state: RootState) => state.auth);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const visibleLinks = links.filter(
    (link) =>
      (link.path !== '/analytics' || user?.permissions?.includes('access_analytics')) &&
      (link.path !== '/classifications' || user?.permissions?.includes('review_content')) &&
      (link.path !== '/users' || user?.userType === 'government')
  );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    setMenuOpen(false);
    setMobileNavOpen(false);
    await dispatch(logoutUser(false));
    toast.success('Signed out');
    navigate('/');
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <header className="sticky top-0 z-50 px-4 pt-4 sm:px-6 lg:px-10">
      <div className="liquid-glass-nav mx-auto flex max-w-7xl flex-col rounded-[16px] px-4 sm:px-5">
        <div className="flex h-16 items-center justify-between gap-3">
          <Link to="/dashboard" className="group flex min-w-0 items-center gap-3">
            <span className="liquid-glass-nav-button flex size-10 shrink-0 items-center justify-center rounded-2xl font-mono text-xs font-medium text-foreground">
              MR
            </span>
            <div className="min-w-0">
              <p className="truncate font-brand text-lg font-bold tracking-tight text-foreground">
                Misinformation Reviewer
              </p>
              <p className="hidden text-[11px] uppercase tracking-[0.24em] text-muted-foreground sm:block">
                Telangana & Andhra Pradesh
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-2 md:flex">
            {visibleLinks.map((link) => {
              const active = location.pathname.startsWith(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`rounded-[12px] px-4 py-2 text-sm font-medium transition ${
                    active
                      ? 'liquid-glass-nav-button text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className="liquid-glass-nav-button flex size-10 items-center justify-center rounded-[16px] text-foreground md:hidden"
              aria-expanded={mobileNavOpen}
              aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMobileNavOpen((value) => !value)}
            >
              {mobileNavOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((value) => !value)}
                className="liquid-glass-nav-button flex items-center gap-3 rounded-[16px] px-3 py-2 text-sm text-foreground"
                aria-expanded={menuOpen}
                aria-label="Open account menu"
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-[#0084FF]/10 font-medium text-foreground">
                  {user?.username?.charAt(0).toUpperCase() || 'U'}
                </span>
                <span className="hidden md:block">{user?.username}</span>
              </button>

              {menuOpen ? (
                <div className="surface-panel absolute right-0 mt-3 w-56 p-2">
                  <div className="border-b border-border px-3 py-3">
                    <p className="text-sm text-foreground">{user?.username}</p>
                    <p className="text-xs text-muted-foreground">{user?.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-2 w-full rounded-xl px-3 py-2 text-left text-sm text-foreground/80 hover:bg-black/5"
                  >
                    Sign out
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {mobileNavOpen ? (
          <nav className="border-t border-border pb-4 pt-3 md:hidden">
            <div className="grid gap-2">
              {visibleLinks.map((link) => {
                const active = location.pathname.startsWith(link.path);
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`rounded-[12px] px-4 py-3 text-sm font-medium transition ${
                      active
                        ? 'liquid-glass-nav-button text-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        ) : null}
      </div>
    </header>
  );
}
