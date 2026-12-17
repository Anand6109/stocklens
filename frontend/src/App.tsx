import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { WatchlistWidget } from '@/components/watchlist/WatchlistWidget';
import { InstallAppButton } from '@/components/layout/InstallAppButton';
import { HomePage } from '@/pages/HomePage';

const LoginPage = lazy(() =>
  import('@/pages/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const SignupPage = lazy(() =>
  import('@/pages/SignupPage').then((m) => ({ default: m.SignupPage })),
);
const AuthCallbackPage = lazy(() =>
  import('@/pages/AuthCallbackPage').then((m) => ({ default: m.AuthCallbackPage })),
);
const CompanyPage = lazy(() =>
  import('@/pages/CompanyPage').then((m) => ({ default: m.CompanyPage })),
);
const SubscriptionPage = lazy(() =>
  import('@/pages/SubscriptionPage').then((m) => ({ default: m.SubscriptionPage })),
);
const IpoPage = lazy(() =>
  import('@/pages/IpoPage').then((m) => ({ default: m.IpoPage })),
);
const ForgotPasswordPage = lazy(() =>
  import('@/pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })),
);
const ResetPasswordPage = lazy(() =>
  import('@/pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })),
);

function RouteFallback() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="w-7 h-7 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/auth/callback" element={<AuthCallbackPage />} />
            <Route path="/subscription" element={<SubscriptionPage />} />
            <Route path="/ipos" element={<IpoPage />} />
            <Route path="/company" element={<CompanyPage />} />
            <Route path="/company/:ticker" element={<CompanyPage />} />
          </Routes>
        </Suspense>

        {/* Fixed bottom-left widget — only visible when logged in */}
        <WatchlistWidget />

        {/* Fixed bottom-right PWA install button */}
        <InstallAppButton />
      </BrowserRouter>
    </AuthProvider>
  );
}
