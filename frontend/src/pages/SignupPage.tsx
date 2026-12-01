import * as React from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { Eye, EyeOff, BadgeCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  AUTH_EASING,
  AuthDivider,
  AuthFeaturePanel,
  GoogleIcon,
} from '@/components/auth/AuthShared';
import { cn } from '@/lib/utils';
import { apiUrl } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

// ─── Types ────────────────────────────────────────────────────────────────────

interface FormState {
  email: string;
  confirmEmail: string;
  password: string;
}

interface FormErrors {
  email?: string;
  confirmEmail?: string;
  password?: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const FEATURES = [
  {
    title: 'Track companies you like',
    description:
      'Build watchlists and get their announcements and filings in one feed.',
  },
  {
    title: 'Make StockLens your own',
    description:
      'Custom screens and alerts on stocks — built around your portfolio.',
  },
  {
    title: 'Go beyond the numbers',
    description:
      'Key insights and AI summaries of concalls, annual reports, and filings.',
  },
] as const;

// ─── Validation ───────────────────────────────────────────────────────────────

function validate(form: FormState): FormErrors {
  const errors: FormErrors = {};

  if (!form.email.trim()) {
    errors.email = 'Email is required.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!form.confirmEmail.trim()) {
    errors.confirmEmail = 'Please re-enter your email.';
  } else if (form.email !== form.confirmEmail) {
    errors.confirmEmail = 'Email addresses do not match.';
  }

  if (!form.password) {
    errors.password = 'Password is required.';
  } else if (form.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }

  return errors;
}

// ─── Password strength indicator ──────────────────────────────────────────────

function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;

  const checks = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  const score = checks.filter(Boolean).length;

  const labels = ['Weak', 'Fair', 'Good', 'Strong'] as const;
  const colors = [
    'bg-red-500',
    'bg-yellow-500',
    'bg-blue-500',
    'bg-violet-500',
  ] as const;

  return (
    <div className="flex items-center gap-2 mt-1.5" aria-live="polite">
      <div className="flex gap-1 flex-1">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={cn(
              'h-1 flex-1 rounded-full transition-colors duration-300',
              i < score ? colors[score - 1] : 'bg-border',
            )}
          />
        ))}
      </div>
      <span className="text-xs text-muted-foreground shrink-0">
        {labels[score - 1] ?? ''}
      </span>
    </div>
  );
}

// ─── Signup form ──────────────────────────────────────────────────────────────

function SignupForm() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [form, setForm] = React.useState<FormState>({
    email: '',
    confirmEmail: '',
    password: '',
  });
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [serverError, setServerError] = React.useState(() => searchParams.get('error') ?? '');
  const [showPassword, setShowPassword] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setServerError('');
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validationErrors = validate(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setIsSubmitting(true);
    setServerError('');
    try {
      const res = await fetch(apiUrl('/api/auth/register'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, password: form.password }),
      });
      const data = (await res.json()) as { token?: string; user?: { id: string; email: string }; error?: string };
      if (!res.ok) {
        setServerError(data.error ?? 'Registration failed. Please try again.');
        return;
      }
      if (data.token && data.user) {
        login(data.token, data.user);
        navigate('/');
      }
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
      {/* Header */}
      <div className="mb-7">
        {/* Mobile-only wordmark */}
        <Link
          to="/"
          className="lg:hidden font-display font-semibold text-foreground text-base tracking-tight hover:text-violet-400 transition-colors mb-6 block"
        >
          StockLens
        </Link>

        <h2 className="font-display font-bold text-foreground text-2xl leading-tight">
          Create your free account
        </h2>
        <p className="mt-1.5 text-sm text-foreground-secondary">
          Already have an account?{' '}
          <Link
            to="/login"
            className="text-violet-400 hover:text-violet-300 font-medium transition-colors"
          >
            Log in
          </Link>
        </p>
      </div>

      {/* OAuth */}
      <div className="flex flex-col gap-3">
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="w-full font-medium"
          onClick={() => window.location.assign(apiUrl('/api/auth/google?mode=signup'))}
        >
          <GoogleIcon className="w-4 h-4" />
          Continue with Google
        </Button>
      </div>

      <div className="my-6">
        <AuthDivider label="or with email" />
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        {/* Email */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className="text-sm font-medium text-foreground">
            Email
          </label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="off"
            placeholder="you@example.com"
            value={form.email}
            onChange={handleChange}
            error={errors.email}
            aria-invalid={!!errors.email}
          />
        </div>

        {/* Re-enter Email */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="confirmEmail"
            className="text-sm font-medium text-foreground"
          >
            Re-enter email
          </label>
          <Input
            id="confirmEmail"
            name="confirmEmail"
            type="email"
            autoComplete="off"
            autoCapitalize="off"
            placeholder="you@example.com"
            value={form.confirmEmail}
            onChange={handleChange}
            error={errors.confirmEmail}
            aria-invalid={!!errors.confirmEmail}
          />
          {!errors.confirmEmail && (
            <p className="text-xs text-muted-foreground">
              We promise we won&apos;t spam.
            </p>
          )}
        </div>

        {/* Password */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="password"
            className="text-sm font-medium text-foreground"
          >
            Password
          </label>
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Min. 8 characters"
              value={form.password}
              onChange={handleChange}
              error={errors.password}
              aria-invalid={!!errors.password}
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-3 text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <PasswordStrength password={form.password} />
        </div>

        {/* Server error */}
        {serverError && (
          <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
            {serverError}
          </p>
        )}

        {/* Terms */}
        <p className="text-xs text-muted-foreground leading-relaxed">
          By creating an account you agree to the{' '}
          <Link
            to="/terms"
            className="text-violet-400 hover:text-violet-300 transition-colors"
          >
            Terms of Use
          </Link>{' '}
          and have read the{' '}
          <Link
            to="/privacy"
            className="text-violet-400 hover:text-violet-300 transition-colors"
          >
            Privacy Policy
          </Link>
          .
        </p>

        {/* Submit */}
        <Button
          type="submit"
          size="lg"
          className="w-full tracking-wide"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <span className="flex items-center gap-2">
              <svg
                className="w-4 h-4 animate-spin"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v8H4z"
                />
              </svg>
              Creating account…
            </span>
          ) : (
            'Create account'
          )}
        </Button>
      </form>
    </motion.div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function SignupPage() {
  return (
    <div className="min-h-screen min-w-[360px] grid lg:grid-cols-[1fr_1fr] xl:grid-cols-[1.1fr_0.9fr]">
      {/* Left — feature panel */}
      <AuthFeaturePanel
        badgeIcon={BadgeCheck}
        badgeText="Free account. No credit card needed."
        heading="Keep track of companies you like."
        subheading="Analysing stocks on StockLens is free. An account lets you track companies, set alerts and read deeper insights."
        features={FEATURES}
      />

      {/* Right — form */}
      <div className="flex items-center justify-center bg-background px-6 py-12">
        <SignupForm />
      </div>
    </div>
  );
}

