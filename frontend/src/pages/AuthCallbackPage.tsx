import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, type AuthUser } from '@/contexts/AuthContext';

export function AuthCallbackPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const handledRef = React.useRef(false);

  React.useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;

    const hash = window.location.hash.startsWith('#')
      ? window.location.hash.slice(1)
      : window.location.hash;
    const params = new URLSearchParams(hash);
    const token = params.get('token');
    const rawUser = params.get('user');

    if (token && rawUser) {
      try {
        const user = JSON.parse(rawUser) as AuthUser;
        if (user?.id && user?.email) {
          login(token, user);
          navigate('/', { replace: true });
          return;
        }
      } catch {
        // Fall through to error redirect
      }
    }

    navigate(
      `/login?error=${encodeURIComponent('Google sign-in failed. Please try again.')}`,
      { replace: true },
    );
  }, [login, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground-secondary text-sm">
      Completing sign-in…
    </div>
  );
}
