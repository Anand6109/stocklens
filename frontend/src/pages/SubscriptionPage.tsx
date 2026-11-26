import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Sparkles } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { useAuth } from '@/contexts/AuthContext';

export function SubscriptionPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1 pt-24 pb-16 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto w-full">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-foreground-secondary hover:text-foreground transition-colors mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to home
        </Link>

        <div className="rounded-2xl bg-surface border border-border p-6 sm:p-8 flex flex-col gap-6">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-500/10 border border-violet-500/30 text-violet-300 text-xs font-medium mb-3">
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                Current Plan
              </span>
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-foreground">
                StockLens Free
              </h1>
              {user && (
                <p className="text-sm text-foreground-secondary mt-1">
                  Signed in as {user.email}
                </p>
              )}
            </div>
            <span className="text-xl font-display font-bold text-foreground">
              ₹0 <span className="text-xs font-normal text-muted-foreground">/ month</span>
            </span>
          </div>

          <ul className="flex flex-col gap-3 border-t border-border pt-5 text-sm text-foreground-secondary">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-violet-400 shrink-0" aria-hidden="true" />
              Live Indian stock metrics &amp; Screener ratios
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-violet-400 shrink-0" aria-hidden="true" />
              Personal stock watchlist &amp; saved companies
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-violet-400 shrink-0" aria-hidden="true" />
              Curated corporate news &amp; event tracking
            </li>
          </ul>
        </div>
      </main>
    </div>
  );
}
