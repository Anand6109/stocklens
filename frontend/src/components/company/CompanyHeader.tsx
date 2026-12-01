import * as React from 'react';
import { ExternalLink, TrendingUp, Bookmark, BookmarkCheck, Loader2 } from 'lucide-react';
import type { CompanyData } from '@/data/companies';
import { useAuth } from '@/contexts/AuthContext';
import { addToWatchlist, removeFromWatchlist } from '@/services/watchlistApi';
import { RegisterPromptModal } from '@/components/auth/RegisterPromptModal';

interface CompanyHeaderProps {
  company: CompanyData;
}

export function CompanyHeader({ company }: CompanyHeaderProps) {
  const { user, token } = useAuth();

  const [showRegisterModal, setShowRegisterModal] = React.useState(false);
  const [inWatchlist, setInWatchlist] = React.useState(false);
  const [watchlistLoading, setWatchlistLoading] = React.useState(false);

  const handleWatchlistClick = async () => {
    if (!user || !token) {
      setShowRegisterModal(true);
      return;
    }

    setWatchlistLoading(true);
    try {
      if (inWatchlist) {
        await removeFromWatchlist(company.nseCode || company.name, token);
        setInWatchlist(false);
      } else {
        await addToWatchlist(
          company.nseCode || company.name,
          company.name,
          token,
        );
        setInWatchlist(true);
      }
    } catch {
      // silently fail
    } finally {
      setWatchlistLoading(false);
    }
  };

  return (
    <>
      <section className="flex flex-col gap-5 pt-2 pb-6 border-b border-border/80">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          {/* Company identity */}
          <div className="flex items-start gap-3.5">
            {/* Logo emblem */}
            <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0 text-amber-400 shadow-sm mt-0.5">
              <svg
                className="w-7 h-7"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" className="stroke-amber-400" />
                <path
                  d="M12 6c-2.5 3-1.5 5.5 0 7 1.5-1.5 2.5-4 0-7z"
                  fill="currentColor"
                  className="text-amber-400"
                />
                <path
                  d="M12 13c-1.5 2-1 3.5 0 4.5 1-1 1.5-2.5 0-4.5z"
                  fill="currentColor"
                  className="text-amber-300"
                />
              </svg>
            </div>

            <div className="flex flex-col gap-1.5">
              <h1 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl text-foreground tracking-tight leading-tight">
                {company.name}
              </h1>

              {/* Exchange identifiers */}
              <div className="flex flex-wrap items-center gap-3 text-xs text-foreground-secondary">
                {company.bseCode && company.bseCode !== 'NA' ? (
                  <a
                    href={
                      company.bseUrl ||
                      `https://www.bseindia.com/stock-share-price/${company.name
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-')
                        .replace(/^-|-$/g, '')}/${company.nseCode || 'stock'}/${company.bseCode}/`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface border border-border hover:border-violet-600 hover:text-foreground transition-colors group"
                    aria-label={`BSE code ${company.bseCode}`}
                  >
                    <ExternalLink className="w-3 h-3 text-violet-400 group-hover:text-violet-300" />
                    <span>BSE: {company.bseCode}</span>
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface border border-border text-xs text-muted-foreground">
                    BSE: NA
                  </span>
                )}

                {company.nseCode && company.nseCode !== 'NA' ? (
                  <a
                    href={`https://www.nseindia.com/get-quotes/equity?symbol=${company.nseCode}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface border border-border hover:border-violet-600 hover:text-foreground transition-colors group"
                    aria-label={`NSE ticker ${company.nseCode}`}
                  >
                    <ExternalLink className="w-3 h-3 text-violet-400 group-hover:text-violet-300" />
                    <span>NSE: {company.nseCode}</span>
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface border border-border text-xs text-muted-foreground">
                    NSE: NA
                  </span>
                )}

                {company.industry && company.industry !== 'NA' ? (
                  <span className="hidden sm:inline-flex text-muted-foreground text-xs self-center">
                    • {company.industry}
                  </span>
                ) : (
                  <span className="hidden sm:inline-flex text-muted-foreground text-xs self-center">
                    • Industry: NA
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Live Price Block + Watchlist */}
          <div className="flex flex-col items-start md:items-end self-start bg-surface/50 md:bg-transparent p-3 md:p-0 rounded-lg border md:border-none border-border gap-2">
            <div className="flex items-baseline gap-2.5">
              <span className="font-display font-bold text-2xl sm:text-3xl text-foreground tracking-tight">
                {company.currentPrice || 'NA'}
              </span>
              {company.priceChangePercent && company.priceChangePercent !== 'NA' ? (
                <span
                  className={`inline-flex items-center gap-1 text-sm font-semibold ${
                    company.isPositive ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                  {company.priceChangePercent}
                </span>
              ) : (
                <span className="inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded bg-surface border border-border text-muted-foreground">
                  NA
                </span>
              )}
            </div>
            <span className="text-xs text-muted-foreground">
              {company.priceDate === 'NA' || !company.priceDate
                ? 'Price Date: NA'
                : company.priceDate}
            </span>

            {/* Watchlist button */}
            <button
              onClick={handleWatchlistClick}
              disabled={watchlistLoading}
              className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 disabled:opacity-60 ${
                inWatchlist
                  ? 'bg-violet-600/20 border-violet-600/50 text-violet-300 hover:bg-violet-600/30'
                  : 'bg-surface border-border text-muted-foreground hover:border-violet-600 hover:text-violet-300'
              }`}
              aria-label={inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
            >
              {watchlistLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : inWatchlist ? (
                <BookmarkCheck className="w-3.5 h-3.5" />
              ) : (
                <Bookmark className="w-3.5 h-3.5" />
              )}
              {inWatchlist ? 'In watchlist' : 'Add to watchlist'}
            </button>
          </div>
        </div>
      </section>

      {/* Register prompt modal */}
      {showRegisterModal && (
        <RegisterPromptModal onClose={() => setShowRegisterModal(false)} />
      )}
    </>
  );
}
