import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { WatchlistWidget } from '@/components/watchlist/WatchlistWidget';
import { InstallAppButton } from '@/components/layout/InstallAppButton';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { SignupPage } from '@/pages/SignupPage';
import { AuthCallbackPage } from '@/pages/AuthCallbackPage';
import { CompanyPage } from '@/pages/CompanyPage';
import { SubscriptionPage } from '@/pages/SubscriptionPage';
import { IpoPage } from '@/pages/IpoPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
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

        {/* Fixed bottom-left widget — only visible when logged in */}
        <WatchlistWidget />

        {/* Fixed bottom-right PWA install button */}
        <InstallAppButton />
      </BrowserRouter>
    </AuthProvider>
  );
}
