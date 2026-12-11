import * as React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { KeyRound, MailCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  AUTH_EASING,
  AuthBackToHome,
  AuthFeaturePanel,
} from '@/components/auth/AuthShared';
import { apiUrl } from '@/lib/api';

const RECOVERY_FEATURES = [
  {
    title: 'Quick account recovery',
    description:
      'Verify your registered email address to securely reset your password.',
  },
  {
    title: 'Google Sign-In accounts',
    description:
      'If you signed up with Google, you can log in directly using Continue with Google.',
  },
  {
    title: 'Your watchlists stay safe',
    description:
      'All saved NSE stocks, alerts, and preferences remain intact after recovery.',
  },
] as const;

function validateEmail(email: string): string | undefined {
  if (!email.trim()) return 'Email is required.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Enter a valid email address.';
  }
  return undefined;
}

function ForgotPasswordForm() {
  const [email, setEmail] = React.useState('');
  const [error, setError] = React.useState<string | undefined>(undefined);
  const [serverError, setServerError] = React.useState('');
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submittedEmail, setSubmittedEmail] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateEmail(email);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(undefined);
    setServerError('');
    setIsSubmitting(true);

    try {
      const cleanEmail = email.trim();
      const res = await fetch(apiUrl('/api/auth/forgot-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = (await res.json()) as { error?: string };

      if (!res.ok) {
        setServerError(data.error || 'Could not process reset request.');
        return;
      }

      setSubmittedEmail(cleanEmail);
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
          Reset your password
        </h2>
        <p className="mt-1.5 text-sm text-foreground-secondary">
          Enter the email linked to your{' '}
          <Link
            to="/"
            className="text-foreground hover:text-violet-400 font-medium transition-colors"
          >
            StockLens
          </Link>{' '}
          account.
        </p>
      </div>

      {submittedEmail ? (
        <div className="rounded-xl bg-surface border border-border p-5 flex flex-col gap-4">
          <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <MailCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <h3 className="font-display font-semibold text-base text-foreground">
              Reset link requested
            </h3>
            <p className="text-sm text-foreground-secondary leading-relaxed">
              If an account exists for{' '}
              <span className="text-foreground font-medium">{submittedEmail}</span>,
              password reset instructions will be sent there.
            </p>
          </div>
          <div className="flex flex-col gap-2 pt-1">
            <Button asChild size="lg" className="w-full">
              <Link to="/login">Back to Log in</Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setSubmittedEmail(null)}
            >
              Try a different email
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="reset-email" className="text-sm font-medium text-foreground">
              Email
            </label>
            <Input
              id="reset-email"
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="off"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(undefined);
              }}
              error={error}
              aria-invalid={!!error}
            />
          </div>

          {serverError && (
            <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
              {serverError}
            </p>
          )}

          <Button type="submit" size="lg" className="w-full mt-1" disabled={isSubmitting}>
            {isSubmitting ? 'Sending link…' : 'Send reset link'}
          </Button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-foreground-secondary">
        Remember your password?{' '}
        <Link
          to="/login"
          className="text-violet-400 hover:text-violet-300 font-medium transition-colors"
        >
          Log in
        </Link>
      </p>
    </motion.div>
  );
}

export function ForgotPasswordPage() {
  return (
    <div className="min-h-screen min-w-[360px] grid lg:grid-cols-[1fr_1fr] xl:grid-cols-[1.1fr_0.9fr]">
      <AuthFeaturePanel
        badgeIcon={KeyRound}
        badgeText="Account recovery"
        heading="Forgot your password?"
        subheading="We'll help you get back to your watchlists and research."
        features={RECOVERY_FEATURES}
      />

      <div className="flex items-center justify-center bg-background px-6 py-12">
        <ForgotPasswordForm />
      </div>
    </div>
  );
}
