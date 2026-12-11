import * as React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { CheckCircle2, Eye, EyeOff, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  AUTH_EASING,
  AuthBackToHome,
  AuthFeaturePanel,
} from '@/components/auth/AuthShared';
import { apiUrl } from '@/lib/api';

const RESET_FEATURES = [
  {
    title: 'Choose a strong password',
    description:
      'Use at least 8 characters to keep your StockLens account and watchlists secure.',
  },
  {
    title: 'Single-use reset link',
    description:
      'Each password reset link expires in 15 minutes and can only be used once.',
  },
  {
    title: 'Instant sign-in',
    description:
      'Log right back in with your new password as soon as it is updated.',
  },
] as const;

function ResetPasswordForm() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState<string | undefined>(undefined);
  const [confirmError, setConfirmError] = React.useState<string | undefined>(undefined);
  const [serverError, setServerError] = React.useState('');
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isSuccess, setIsSuccess] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');

    if (!token) {
      setServerError('Reset token is missing. Please request a new reset link.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setError(undefined);

    if (password !== confirmPassword) {
      setConfirmError('Passwords do not match.');
      return;
    }
    setConfirmError(undefined);

    setIsSubmitting(true);
    try {
      const res = await fetch(apiUrl('/api/auth/reset-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = (await res.json()) as { error?: string };

      if (!res.ok) {
        setServerError(data.error || 'Could not reset password.');
        return;
      }

      setIsSuccess(true);
    } catch {
      setServerError('Network error. Please check your connection.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: AUTH_EASING }}
      className="flex flex-col justify-center w-full max-w-sm mx-auto px-4 py-12 sm:px-0"
    >
      <div className="mb-8">
        <AuthBackToHome />
        <h2 className="font-display font-bold text-foreground text-2xl leading-tight">
          Set a new password
        </h2>
        <p className="mt-1.5 text-sm text-foreground-secondary">
          Enter your new password for{' '}
          <Link
            to="/"
            className="text-foreground hover:text-violet-400 font-medium transition-colors"
          >
            StockLens
          </Link>
          .
        </p>
      </div>

      {isSuccess ? (
        <div className="rounded-xl bg-surface border border-border p-5 flex flex-col gap-4">
          <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <h3 className="font-display font-semibold text-base text-foreground">
              Password updated
            </h3>
            <p className="text-sm text-foreground-secondary leading-relaxed">
              Your password has been reset. You can now log in with your new password.
            </p>
          </div>
          <Button asChild size="lg" className="w-full">
            <Link to="/login">Go to Log in</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="new-password" className="text-sm font-medium text-foreground">
              New password
            </label>
            <div className="relative">
              <Input
                id="new-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(undefined);
                }}
                error={error}
                aria-invalid={!!error}
                className="pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-3 text-muted-foreground hover:text-foreground transition-colors rounded"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="confirm-password" className="text-sm font-medium text-foreground">
              Confirm new password
            </label>
            <Input
              id="confirm-password"
              name="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Re-enter your new password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (confirmError) setConfirmError(undefined);
              }}
              error={confirmError}
              aria-invalid={!!confirmError}
            />
          </div>

          {serverError && (
            <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
              {serverError}
            </p>
          )}

          <Button type="submit" size="lg" className="w-full mt-1" disabled={isSubmitting}>
            {isSubmitting ? 'Updating password…' : 'Reset password'}
          </Button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-foreground-secondary">
        Need a new link?{' '}
        <Link
          to="/forgot-password"
          className="text-violet-400 hover:text-violet-300 font-medium transition-colors"
        >
          Request again
        </Link>
      </p>
    </motion.div>
  );
}

export function ResetPasswordPage() {
  return (
    <div className="min-h-screen min-w-[360px] grid lg:grid-cols-[1fr_1fr] xl:grid-cols-[1.1fr_0.9fr]">
      <AuthFeaturePanel
        badgeIcon={KeyRound}
        badgeText="Account recovery"
        heading="Create a new password."
        subheading="Almost done — pick a strong password for your account."
        features={RESET_FEATURES}
      />

      <div className="flex items-center justify-center bg-background px-6 py-12">
        <ResetPasswordForm />
      </div>
    </div>
  );
}
