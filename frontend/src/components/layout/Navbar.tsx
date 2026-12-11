import * as React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Bookmark, CreditCard, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth, type AuthUser } from '@/contexts/AuthContext';

function getInitials(user: AuthUser): string {
  const name = user.name?.trim();
  if (name) {
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return parts[0][0].toUpperCase();
  }

  const localPart = user.email.split('@')[0] || '';
  const emailParts = localPart.split(/[._-]+/).filter(Boolean);
  if (emailParts.length >= 2) {
    return `${emailParts[0][0]}${emailParts[1][0]}`.toUpperCase();
  }
  return (localPart[0] || 'U').toUpperCase();
}

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const closeTimerRef = React.useRef<number | null>(null);

  const openMenu = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setMenuOpen(true);
  };

  const scheduleCloseMenu = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      setMenuOpen(false);
      closeTimerRef.current = null;
    }, 120);
  };

  React.useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  React.useEffect(() => {
    if (!menuOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const handleWatchlistClick = () => {
    setMenuOpen(false);
    window.dispatchEvent(new CustomEvent('stocklens:open-watchlist'));
  };

  const handleSubscriptionClick = () => {
    setMenuOpen(false);
    navigate('/subscription');
  };

  const handleLogoutClick = () => {
    setMenuOpen(false);
    logout();
    navigate('/');
  };

  return (
    <motion.header
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="fixed top-0 left-0 right-0 z-50 bg-background border-b border-border"
    >
      <nav
        className="mx-auto flex items-center justify-between px-4 sm:px-6 lg:px-8 h-14 max-w-screen-xl"
        aria-label="Main navigation"
      >
        {/* Home / Logo + Primary Links */}
        <div className="flex items-center gap-6">
          <Link
            to="/"
            className="font-display font-semibold text-foreground text-base tracking-tight hover:text-violet-400 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded"
            aria-label="StockLens home"
          >
            StockLens
          </Link>

          <div className="flex items-center gap-4 text-sm">
            <Link
              to="/"
              className={`transition-colors duration-150 ${
                pathname === '/'
                  ? 'text-foreground font-medium'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Research
            </Link>
            <Link
              to="/ipos"
              className={`inline-flex items-center gap-1.5 transition-colors duration-150 ${
                pathname.startsWith('/ipos')
                  ? 'text-violet-400 font-medium'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>IPOs</span>
              <span className="px-1.5 py-0.5 text-[10px] font-medium rounded-full bg-emerald-500/15 text-emerald-400 leading-none">
                GMP
              </span>
            </Link>
          </div>
        </div>

        {/* Auth buttons or Profile avatar */}
        {user ? (
          <div
            className="relative"
            ref={menuRef}
            onMouseEnter={openMenu}
            onMouseLeave={scheduleCloseMenu}
          >
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Open profile menu"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="w-9 h-9 rounded-full bg-violet-600/20 border border-violet-500/40 text-violet-300 font-display font-semibold text-xs tracking-wide flex items-center justify-center hover:bg-violet-600/30 hover:border-violet-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            >
              {getInitials(user)}
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-full pt-2 z-50">
                <div
                  role="menu"
                  className="w-56 rounded-xl bg-[#111113] border border-border shadow-2xl py-1.5"
                >
                <div className="px-3.5 py-2.5 border-b border-border/80">
                  {user.name && (
                    <p className="text-sm font-semibold text-foreground truncate">
                      {user.name}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground truncate">
                    {user.email}
                  </p>
                </div>

                <div className="py-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleWatchlistClick}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-foreground hover:bg-white/5 transition-colors text-left"
                  >
                    <Bookmark className="w-4 h-4 text-violet-400" aria-hidden="true" />
                    Watchlist
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleSubscriptionClick}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-foreground hover:bg-white/5 transition-colors text-left"
                  >
                    <CreditCard className="w-4 h-4 text-violet-400" aria-hidden="true" />
                    Subscription
                  </button>
                </div>

                <div className="pt-1 border-t border-border/80">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogoutClick}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-colors text-left"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    Logout
                  </button>
                </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/login">Log in</Link>
            </Button>
            <Button variant="default" size="sm" asChild>
              <Link to="/signup">Create account</Link>
            </Button>
          </div>
        )}
      </nav>
    </motion.header>
  );
}
