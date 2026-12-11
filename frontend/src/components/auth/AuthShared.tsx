import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, CheckCircle2, type LucideIcon } from 'lucide-react';

export const AUTH_EASING = [0.22, 1, 0.36, 1] as const;

export interface AuthFeatureItem {
  title: string;
  description: string;
}

interface AuthFeaturePanelProps {
  badgeIcon: LucideIcon;
  badgeText: string;
  heading: string;
  subheading: string;
  features: readonly AuthFeatureItem[];
}

export function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}

export function AuthBackToHome() {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors mb-6 self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded"
    >
      <ArrowLeft className="w-4 h-4" aria-hidden="true" />
      <span>Back to StockLens</span>
    </Link>
  );
}

export function AuthDivider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3" role="separator" aria-label={label}>
      <div className="flex-1 h-px bg-border" />
      <span className="text-xs text-muted-foreground shrink-0">{label}</span>
      <div className="flex-1 h-px bg-border" />
    </div>
  );
}

export function AuthFeaturePanel({
  badgeIcon: BadgeIcon,
  badgeText,
  heading,
  subheading,
  features,
}: AuthFeaturePanelProps) {
  return (
    <div className="hidden lg:flex flex-col justify-between bg-surface border-r border-border p-10 xl:p-14">
      <div className="flex flex-col gap-8">
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: AUTH_EASING }}
        >
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border text-xs font-medium text-foreground-secondary">
            <BadgeIcon className="w-3 h-3 text-violet-400" aria-hidden="true" />
            {badgeText}
          </span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: AUTH_EASING, delay: 0.08 }}
          className="flex flex-col gap-3"
        >
          <h1 className="font-display font-bold text-foreground leading-tight text-4xl xl:text-5xl">
            {heading}
          </h1>
          <p className="text-foreground-secondary text-base leading-relaxed max-w-xs">
            {subheading}
          </p>
        </motion.div>

        <motion.ul
          className="flex flex-col gap-6 mt-2"
          initial="hidden"
          animate="visible"
          variants={{
            visible: { transition: { staggerChildren: 0.1, delayChildren: 0.2 } },
            hidden: {},
          }}
        >
          {features.map((feature) => (
            <motion.li
              key={feature.title}
              variants={{
                hidden: { opacity: 0, x: -12 },
                visible: { opacity: 1, x: 0, transition: { duration: 0.45, ease: AUTH_EASING } },
              }}
              className="flex gap-3"
            >
              <CheckCircle2
                className="w-5 h-5 text-violet-500 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-foreground leading-snug">
                  {feature.title}
                </p>
                <p className="text-sm text-foreground-secondary mt-0.5 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </motion.li>
          ))}
        </motion.ul>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.6 }}
      >
        <Link
          to="/"
          className="inline-block font-display font-semibold text-foreground text-lg tracking-tight hover:text-violet-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded"
        >
          StockLens
        </Link>
      </motion.div>
    </div>
  );
}
