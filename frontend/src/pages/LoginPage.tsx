import * as React from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { Eye, EyeOff, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  AUTH_EASING,
  AuthBackToHome,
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
  password: string;
}

interface FormErrors {
  email?: string;
  password?: string;
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const FEATURES = [
  {
    title: 'Track companies you like',
    description:
      'Build watchlists and get their announcements and filings in one feed.',
  },
  {
    title: 'Research beyond the numbers',
    description:
      'Key insights, AI summaries of concalls, annual reports, and filings.',
  },
  {
    title: 'Make StockLens your own',
    description:
      'Custom screens and alerts on stocks — built for serious investors.',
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
  if (!form.password) {
    errors.password = 'Password is required.';
  } else if (form.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }
  return errors;
}

// ─── Right panel / Form ───────────────────────────────────────────────────────

function LoginForm() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [form, setForm] = React.useState<FormState>({ email: '', password: '' });
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [serverError, setServerError] = React.useState(() => searchParams.get('error') ?? '');
  const [showPassword, setShowPassword] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setServerError('');
    // Clear error on change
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
      const res = await fetch(apiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, password: form.password }),
      });
      const data = (await res.json()) as { token?: string; user?: { id: string; email: string }; error?: string };
      if (!res.ok) {
        setServerError(data.error ?? 'Login failed. Please check your credentials.');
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
      <div className="mb-8">
        <AuthBackToHome />
        <h2 className="font-display font-bold text-foreground text-2xl leading-tight">
          Log in to{' '}
          <Link
            to="/"
            className="hover:text-violet-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded"
          >
            StockLens
          </Link>
        </h2>
      </div>

      {/* OAuth */}
      <div className="flex flex-col gap-3">
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="w-full font-medium"
          onClick={() => window.location.assign(apiUrl('/api/auth/google?mode=login'))}
        >
          <GoogleIcon className="w-4 h-4" />
          Continue with Google
        </Button>
      </div>

      <div className="my-6">
        <AuthDivider label="or with email" />
      </div>

      {/* Email + Password form */}
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        {/* Email */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="email"
            className="text-sm font-medium text-foreground"
          >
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
            aria-describedby={errors.email ? 'email-error' : undefined}
          />
        </div>

        {/* Password */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="password"
              className="text-sm font-medium text-foreground"
            >
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs text-violet-400 hover:text-violet-300 transition-colors"
            >
              Forgot password?
            </Link>
          </div>

          {/* Password wrapper with toggle */}
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="••••••••"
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
              className={cn(
                'absolute right-3 top-3 text-muted-foreground',
                'hover:text-foreground transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded',
                errors.password ? 'top-3' : 'top-3',
              )}
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Server error */}
        {serverError && (
          <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
            {serverError}
          </p>
        )}

        {/* Submit */}
        <Button
          type="submit"
          size="lg"
          className="w-full mt-1"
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
              Logging in…
            </span>
          ) : (
            'Log in'
          )}
        </Button>
      </form>

      {/* Footer */}
      <p className="mt-6 text-center text-sm text-foreground-secondary">
        New to StockLens?{' '}
        <Link
          to="/signup"
          className="text-violet-400 hover:text-violet-300 font-medium transition-colors"
        >
          Create a free account
        </Link>
      </p>
    </motion.div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function LoginPage() {
  return (
    <div className="min-h-screen min-w-[360px] grid lg:grid-cols-[1fr_1fr] xl:grid-cols-[1.1fr_0.9fr]">
      {/* Left — feature panel */}
      <AuthFeaturePanel
        badgeIcon={TrendingUp}
        badgeText="Trusted by smart investors"
        heading="Welcome back."
        subheading="Your watchlists, alerts and research are waiting."
        features={FEATURES}
      />

      {/* Right — form panel */}
      <div className="flex items-center justify-center bg-background px-6 py-12">
        <LoginForm />
      </div>
    </div>
  );
}

