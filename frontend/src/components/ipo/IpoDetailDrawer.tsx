import * as React from 'react';
import { Bookmark, BookmarkCheck, ExternalLink, TrendingDown, TrendingUp, X } from 'lucide-react';
import {
  formatInr,
  getIpoRecommendation,
  getStatusBadgeClass,
  type IpoItem,
} from '@/data/ipos';
import { fetchIpoGmpHistory, type DailyGmpItem } from '@/services/ipoApi';
import { FireRating } from './FireRating';

interface IpoDetailDrawerProps {
  ipo: IpoItem | null;
  isWatchlisted: boolean;
  onToggleWatchlist: (ipoId: string) => void;
  onClose: () => void;
}

/** Slide-over detail drawer showing GMP range, real-time daily GMP history, issue details, and IPO timeline. */
export function IpoDetailDrawer({
  ipo,
  isWatchlisted,
  onToggleWatchlist,
  onClose,
}: IpoDetailDrawerProps) {
  const [dailyRows, setDailyRows] = React.useState<DailyGmpItem[]>([]);
  const [historyLoading, setHistoryLoading] = React.useState(false);
  const [historyError, setHistoryError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!ipo) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [ipo, onClose]);

  React.useEffect(() => {
    if (!ipo) {
      setDailyRows([]);
      setHistoryError(null);
      setHistoryLoading(false);
      return;
    }

    const controller = new AbortController();
    setHistoryLoading(true);
    setHistoryError(null);
    setDailyRows([]);

    fetchIpoGmpHistory(
      { id: ipo.id, sourceUrl: ipo.sourceUrl, price: ipo.price },
      controller.signal,
    )
      .then((res) => {
        setDailyRows(res.items ?? []);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setHistoryError(err instanceof Error ? err.message : 'Unable to load daily GMP history');
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setHistoryLoading(false);
        }
      });

    return () => controller.abort();
  }, [ipo]);

  if (!ipo) return null;

  const hasPositiveGmp = ipo.gmp !== null && ipo.gmp > 0;
  const gmpValueText =
    ipo.gmp !== null ? `₹${ipo.gmp} (${ipo.gmpPct.toFixed(2)}%)` : '₹-- (0.00%)';
  const estListingPrice =
    ipo.price !== null ? `₹${formatInr(ipo.price + (ipo.gmp ?? 0))}` : '-';
  const minInvestment =
    ipo.price !== null && ipo.lot !== null
      ? `₹${formatInr(ipo.price * ipo.lot)}`
      : '-';
  const recommendation = getIpoRecommendation(ipo);

  const issueDetails = [
    { label: 'Issue Price', value: ipo.price !== null ? `₹${formatInr(ipo.price)}` : '-' },
    { label: 'IPO Size', value: ipo.sizeCr !== null ? `₹${ipo.sizeCr.toFixed(2)} Cr` : '-' },
    { label: 'Lot Size', value: ipo.lot !== null ? `${formatInr(ipo.lot)} shares` : '-' },
    { label: 'Min. Investment', value: minInvestment },
    { label: 'Subscription', value: ipo.sub !== null ? `${ipo.sub.toFixed(2)}x` : 'Pending' },
    { label: 'Anchor Investor', value: ipo.anchor ? 'Yes (Backed)' : 'No' },
  ];

  const timelineRows = [
    { label: 'Offer Opens', value: ipo.open },
    { label: 'Offer Closes', value: ipo.close },
    { label: 'Basis of Allotment (BoA)', value: ipo.boa },
    { label: 'Expected Listing', value: ipo.listing, highlight: true },
  ];

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/65 backdrop-blur-xs z-50 transition-opacity"
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="ipo-drawer-title"
        className="fixed top-0 right-0 bottom-0 w-full max-w-xl bg-surface border-l border-border shadow-2xl z-50 flex flex-col p-6 overflow-y-auto"
      >
        <header className="flex items-start justify-between gap-4 pb-4 border-b border-border">
          <div className="flex flex-col gap-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-medium px-2 py-0.5 rounded bg-surface-elevated text-foreground-secondary">
                {ipo.board}
              </span>
              <span
                className={`text-xs font-medium px-2.5 py-0.5 rounded-full whitespace-nowrap ${getStatusBadgeClass(
                  ipo.status,
                )}`}
              >
                {ipo.statusLabel}
              </span>
            </div>
            <h2
              id="ipo-drawer-title"
              className="font-display text-lg font-semibold text-foreground tracking-tight"
            >
              {ipo.name}
            </h2>
            {ipo.listedAt && (
              <span className="font-mono text-xs text-emerald-400 tabular-nums">
                {ipo.listedAt}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close IPO details"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-surface-elevated transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="flex-1 flex flex-col gap-6 py-5">
          {/* GMP Highlight Box */}
          <div className="rounded-xl bg-background border border-border p-4 flex items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-xs text-muted-foreground">Current GMP</span>
              <span
                className={`font-mono text-xl font-semibold tabular-nums ${
                  hasPositiveGmp ? 'text-emerald-400' : 'text-muted-foreground'
                }`}
              >
                {gmpValueText}
              </span>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                Range: ₹{ipo.gmpLow} ↓ / ₹{ipo.gmpHigh} ↑
              </span>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <span className="text-xs text-muted-foreground">Est. Listing</span>
              <span className="font-mono text-base font-medium text-foreground tabular-nums">
                {estListingPrice}
              </span>
              <FireRating rating={ipo.rating} />
            </div>
          </div>

          {/* Everyday GMP Table (Live Data) */}
          <section
            aria-label="Everyday IPO GMP History"
            className="w-full rounded-xl border border-border bg-background overflow-hidden"
          >
            <header className="px-4 py-2.5 bg-surface border-b border-border flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <h3 className="font-display text-sm font-semibold text-foreground whitespace-nowrap">
                  Everyday GMP
                </h3>
                <span className="text-xs text-muted-foreground truncate">
                  · Live History
                </span>
              </div>
              {ipo.price !== null && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-400 font-mono text-xs tabular-nums shrink-0">
                  Issue ₹{formatInr(ipo.price)}
                </span>
              )}
            </header>

            <div className="w-full overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-elevated border-b border-border">
                  <tr>
                    <th
                      scope="col"
                      className="px-3 py-2 text-xs font-medium text-muted-foreground whitespace-nowrap"
                    >
                      GMP Date
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-2 text-xs font-medium text-muted-foreground text-right whitespace-nowrap"
                    >
                      IPO Price
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-2 text-xs font-medium text-muted-foreground text-right whitespace-nowrap"
                    >
                      GMP
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-2 text-xs font-medium text-muted-foreground text-right whitespace-nowrap"
                    >
                      Est. Listing
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-2 text-xs font-medium text-muted-foreground text-right whitespace-nowrap"
                    >
                      Daily Change
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-background">
                  {historyLoading ? (
                    Array.from({ length: 4 }).map((_, idx) => (
                      <tr key={idx} className="animate-pulse">
                        <td className="px-3 py-2.5"><div className="h-3.5 w-20 rounded bg-surface-elevated" /></td>
                        <td className="px-3 py-2.5"><div className="h-3.5 w-12 ml-auto rounded bg-surface-elevated" /></td>
                        <td className="px-3 py-2.5"><div className="h-3.5 w-14 ml-auto rounded bg-surface-elevated" /></td>
                        <td className="px-3 py-2.5"><div className="h-3.5 w-24 ml-auto rounded bg-surface-elevated" /></td>
                        <td className="px-3 py-2.5"><div className="h-3.5 w-14 ml-auto rounded bg-surface-elevated" /></td>
                      </tr>
                    ))
                  ) : historyError ? (
                    <tr>
                      <td colSpan={5} className="px-3 py-4 text-center text-xs text-muted-foreground">
                        {historyError}
                      </td>
                    </tr>
                  ) : dailyRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3 py-4 text-center text-xs text-muted-foreground">
                        Daily GMP history is not available for this IPO yet.
                      </td>
                    </tr>
                  ) : (
                    dailyRows.map((row) => (
                      <tr
                        key={row.date}
                        className="hover:bg-surface transition-colors duration-150"
                      >
                        <td className="px-3 py-2 font-mono text-xs text-foreground tabular-nums whitespace-nowrap">
                          {row.date}
                        </td>
                        <td className="px-3 py-2 font-mono text-xs text-foreground-secondary text-right tabular-nums whitespace-nowrap">
                          {row.price !== null ? `₹${formatInr(row.price)}` : '-'}
                        </td>
                        <td className="px-3 py-2 font-mono text-xs text-emerald-700 dark:text-emerald-400 text-right tabular-nums whitespace-nowrap">
                          ₹{row.gmp.toFixed(2)}
                        </td>
                        <td className="px-3 py-2 font-mono text-xs text-foreground text-right tabular-nums whitespace-nowrap">
                          {row.estListing !== null
                            ? `₹${row.estListing.toFixed(2)} (${row.estPct.toFixed(2)}%)`
                            : '-'}
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">
                          {row.change === null ? (
                            <span className="font-mono text-xs text-muted-foreground tabular-nums">
                              Base
                            </span>
                          ) : row.change > 0 ? (
                            <span className="inline-flex items-center justify-end gap-0.5 font-mono text-xs text-emerald-700 dark:text-emerald-400 tabular-nums">
                              <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>+₹{row.change.toFixed(2)}</span>
                            </span>
                          ) : row.change < 0 ? (
                            <span className="inline-flex items-center justify-end gap-0.5 font-mono text-xs text-red-600 dark:text-red-400 tabular-nums">
                              <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>-₹{Math.abs(row.change).toFixed(2)}</span>
                            </span>
                          ) : (
                            <span className="font-mono text-xs text-muted-foreground tabular-nums">
                              ₹0.00
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Issue Details Grid */}
          <section aria-label="Issue details">
            <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
              Issue Details
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {issueDetails.map((detail) => (
                <div
                  key={detail.label}
                  className="rounded-lg bg-background border border-border p-3"
                >
                  <span className="block text-xs text-muted-foreground">
                    {detail.label}
                  </span>
                  <span className="mt-0.5 block font-mono text-sm text-foreground tabular-nums">
                    {detail.value}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Recommendation */}
          <section aria-label="IPO recommendation">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Recommendation
              </h3>
              <span
                className={`text-xs font-medium px-2.5 py-0.5 rounded-full whitespace-nowrap ${recommendation.badgeClass}`}
              >
                {recommendation.verdict}
              </span>
            </div>
            <div className="rounded-xl bg-background border border-border p-3.5 flex flex-col gap-2">
              <ul className="space-y-1.5 text-xs text-foreground-secondary">
                {recommendation.reasons.map((reason) => (
                  <li key={reason} className="flex items-start gap-2">
                    <span className="mt-1.5 w-1 h-1 rounded-full bg-violet-400 shrink-0" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
              <p className="pt-2 border-t border-border/70 text-[11px] text-muted-foreground">
                Signal derived from live GMP, subscription &amp; anchor data — not investment advice.
              </p>
            </div>
          </section>

          {/* Timeline */}
          <section aria-label="IPO timeline">
            <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
              IPO Timeline
            </h3>
            <div className="rounded-xl bg-background border border-border divide-y divide-border">
              {timelineRows.map((row) => (
                <div
                  key={row.label}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <span className="text-sm text-muted-foreground">{row.label}</span>
                  <span
                    className={`font-mono text-sm tabular-nums ${
                      row.highlight
                        ? 'text-violet-400 font-medium'
                        : 'text-foreground'
                    }`}
                  >
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <p className="text-xs text-muted-foreground font-mono tabular-nums">
            Last GMP update: {ipo.updated}
          </p>
        </div>

        <footer className="pt-4 border-t border-border flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onToggleWatchlist(ipo.id)}
            className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              isWatchlisted
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/20'
                : 'bg-violet-600 text-white hover:bg-violet-500'
            }`}
          >
            {isWatchlisted ? (
              <>
                <BookmarkCheck className="w-4 h-4" />
                <span>Saved to Watchlist</span>
              </>
            ) : (
              <>
                <Bookmark className="w-4 h-4" />
                <span>Add to Watchlist</span>
              </>
            )}
          </button>
          {ipo.sourceUrl && (
            <a
              href={ipo.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open on InvestorGain"
              title="Open on InvestorGain"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-background border border-border text-muted-foreground hover:text-foreground hover:border-zinc-700 transition-colors shrink-0"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </footer>
      </aside>
    </>
  );
}
