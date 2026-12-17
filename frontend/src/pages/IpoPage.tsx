import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpDown,
  CheckCircle2,
  Info,
  RefreshCw,
  Search,
  XCircle,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { FireRating } from '@/components/ipo/FireRating';
import { IpoDetailDrawer } from '@/components/ipo/IpoDetailDrawer';
import { fetchLiveIpoGmp } from '@/services/ipoApi';
import { useAuth } from '@/contexts/AuthContext';
import {
  addIpoToWatchlist,
  getIpoWatchlist,
  removeIpoFromWatchlist,
} from '@/services/watchlistApi';
import {
  formatInr,
  getStatusBadgeClass,
  type IpoFilter,
  type IpoItem,
  type IpoSortKey,
} from '@/data/ipos';

interface KpiCardConfig {
  filter: IpoFilter;
  label: string;
  count: number;
  amountCr: number;
  dotColor?: string;
}

const FILTER_CHIPS: { value: IpoFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active-gmp', label: 'Only Active GMP' },
  { value: 'Mainboard', label: 'Mainboard' },
  { value: 'SME', label: 'SME' },
  { value: 'O', label: 'Open' },
  { value: 'U', label: 'Upcoming' },
  { value: 'L', label: 'Listed' },
];

const SORTABLE_COLUMNS: {
  key: IpoSortKey;
  label: string;
  align: 'left' | 'right' | 'center';
}[] = [
  { key: 'name', label: 'IPO Name', align: 'left' },
  { key: 'gmp', label: 'GMP (Est.)', align: 'right' },
  { key: 'rating', label: 'Rating', align: 'center' },
  { key: 'sub', label: 'Sub', align: 'right' },
  { key: 'price', label: 'Price (₹)', align: 'right' },
  { key: 'size', label: 'IPO Size', align: 'right' },
  { key: 'lot', label: 'Lot', align: 'right' },
];

const DATE_COLUMNS = ['Open', 'Close', 'BoA Dt', 'Listing'];

function formatTimestamp(date: Date): string {
  const day = date.getDate();
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const month = months[date.getMonth()];
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day}-${month} ${hours}:${minutes}`;
}

export function IpoPage() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [ipos, setIpos] = React.useState<IpoItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [activeFilter, setActiveFilter] = React.useState<IpoFilter>('all');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [sortKey, setSortKey] = React.useState<IpoSortKey | null>(null);
  const [sortDir, setSortDir] = React.useState<'asc' | 'desc'>('desc');
  const [selectedIpoId, setSelectedIpoId] = React.useState<string | null>(null);
  const [watchlistedIds, setWatchlistedIds] = React.useState<Set<string>>(() => new Set());
  const [lastUpdated, setLastUpdated] = React.useState<string>('--');
  const [dataSource, setDataSource] = React.useState<string>('investorgain.com');
  const [isStale, setIsStale] = React.useState(false);
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [showGmpInfo, setShowGmpInfo] = React.useState(false);

  const fetchAndApply = React.useCallback(async (forceRefresh: boolean) => {
    setError(null);
    try {
      const [data] = await Promise.all([
        fetchLiveIpoGmp(forceRefresh),
        forceRefresh
          ? new Promise((resolve) => window.setTimeout(resolve, 650))
          : Promise.resolve(),
      ]);
      setIpos(data.items);
      if (data.source) setDataSource(data.source);
      setIsStale(Boolean(data.stale));
      const parsedDate = data.fetchedAt ? new Date(data.fetchedAt) : new Date();
      setLastUpdated(formatTimestamp(parsedDate));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load live IPO GMP data right now.',
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    fetchLiveIpoGmp(false)
      .then((data) => {
        if (!active) return;
        setIpos(data.items);
        if (data.source) setDataSource(data.source);
        setIsStale(Boolean(data.stale));
        const parsedDate = data.fetchedAt ? new Date(data.fetchedAt) : new Date();
        setLastUpdated(formatTimestamp(parsedDate));
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load live IPO GMP data right now.',
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Update page title for SEO and browser tabs
  React.useEffect(() => {
    document.title = 'Live IPO GMP Today — StockLens';
    return () => {
      document.title = 'StockLens — Research and Clarity';
    };
  }, []);

  // Load saved IPO watchlist from MongoDB when logged in
  React.useEffect(() => {
    if (!token) {
      setWatchlistedIds(new Set());
      return;
    }
    let active = true;
    getIpoWatchlist(token)
      .then((saved) => {
        if (!active) return;
        setWatchlistedIds(new Set(saved.map((s) => s.ipoId)));
      })
      .catch(() => {
        // Ignore transient fetch errors
      });
    return () => {
      active = false;
    };
  }, [token]);

  const kpiCards: KpiCardConfig[] = React.useMemo(() => {
    const buildSummary = (
      filter: IpoFilter,
      label: string,
      predicate: (item: IpoItem) => boolean,
      dotColor?: string,
    ): KpiCardConfig => {
      const matched = ipos.filter(predicate);
      const amountCr = matched.reduce((sum, item) => sum + (item.sizeCr ?? 0), 0);
      return { filter, label, count: matched.length, amountCr, dotColor };
    };

    return [
      buildSummary('all', 'Total IPOs', () => true),
      buildSummary('U', 'Upcoming', (i) => i.status === 'U', 'bg-indigo-400'),
      buildSummary('O', 'Open', (i) => i.status === 'O', 'bg-emerald-400'),
      buildSummary('CT', 'Closing Today', (i) => i.status === 'CT', 'bg-amber-400'),
      buildSummary('C', 'Closed', (i) => i.status === 'C', 'bg-red-400'),
    ];
  }, [ipos]);

  const filteredRows = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const rows = ipos.filter((item) => {
      if (activeFilter === 'active-gmp' && (!item.gmp || item.gmp <= 0)) return false;
      if (activeFilter === 'Mainboard' && item.board !== 'Mainboard') return false;
      if (activeFilter === 'SME' && !item.board.includes('SME')) return false;
      if (
        (activeFilter === 'O' ||
          activeFilter === 'U' ||
          activeFilter === 'CT' ||
          activeFilter === 'C' ||
          activeFilter === 'L') &&
        item.status !== activeFilter
      ) {
        return false;
      }

      if (query) {
        const matchesName = item.name.toLowerCase().includes(query);
        const matchesBoard = item.board.toLowerCase().includes(query);
        const matchesStatus = item.statusLabel.toLowerCase().includes(query);
        if (!matchesName && !matchesBoard && !matchesStatus) return false;
      }

      return true;
    });

    if (!sortKey) return rows;

    return [...rows].sort((a, b) => {
      let va: string | number | boolean | null =
        sortKey === 'size' ? a.sizeCr : a[sortKey];
      let vb: string | number | boolean | null =
        sortKey === 'size' ? b.sizeCr : b[sortKey];

      if (typeof va === 'boolean') va = va ? 1 : 0;
      if (typeof vb === 'boolean') vb = vb ? 1 : 0;
      if (va === null || va === undefined) va = -1;
      if (vb === null || vb === undefined) vb = -1;

      if (typeof va === 'string' && typeof vb === 'string') {
        return sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
      }

      return sortDir === 'asc'
        ? Number(va) - Number(vb)
        : Number(vb) - Number(va);
    });
  }, [ipos, activeFilter, searchQuery, sortKey, sortDir]);

  const selectedIpo = React.useMemo(
    () => ipos.find((item) => item.id === selectedIpoId) ?? null,
    [ipos, selectedIpoId],
  );

  const handleSort = (key: IpoSortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    void fetchAndApply(true);
  };

  const handleToggleWatchlist = async (ipoId: string) => {
    if (!user || !token) {
      navigate('/login');
      return;
    }

    const target = ipos.find((item) => item.id === ipoId);
    const wasSaved = watchlistedIds.has(ipoId);

    setWatchlistedIds((prev) => {
      const next = new Set(prev);
      if (wasSaved) next.delete(ipoId);
      else next.add(ipoId);
      return next;
    });

    try {
      if (wasSaved) {
        await removeIpoFromWatchlist(ipoId, token);
      } else {
        await addIpoToWatchlist(ipoId, target?.name || ipoId, target?.board || 'Mainboard', token);
      }
    } catch {
      // Revert optimistic update on failure
      setWatchlistedIds((prev) => {
        const next = new Set(prev);
        if (wasSaved) next.add(ipoId);
        else next.delete(ipoId);
        return next;
      });
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1 pt-14">
        <div className="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex flex-col gap-6">
          {/* Page Header */}
          <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
                  Live IPO GMP
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                Real-time Grey Market Premiums, subscription demand, and listing estimates across Mainboard &amp; SME IPOs.
              </p>
            </div>

            <div className="flex items-center gap-3 self-start sm:self-auto">
              <span className="text-xs font-mono text-muted-foreground tabular-nums">
                Updated {lastUpdated}
              </span>
              <button
                type="button"
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-border text-xs font-medium text-foreground-secondary hover:text-foreground hover:border-zinc-700 disabled:opacity-70 transition-colors"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-violet-400' : ''}`}
                />
                <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
              </button>
            </div>
          </header>

          {/* Market Summary KPI Strip */}
          <section
            aria-label="IPO Market Summary"
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3"
          >
            {kpiCards.map((card, idx) => {
              const isActive = activeFilter === card.filter;
              return (
                <button
                  key={card.filter}
                  type="button"
                  onClick={() => setActiveFilter(card.filter)}
                  className={`relative overflow-hidden text-left rounded-xl p-4 border transition-colors ${
                    isActive
                      ? 'bg-surface border-violet-500/60 ring-1 ring-violet-500/30'
                      : 'bg-surface border-border hover:border-zinc-700'
                  }`}
                >
                  {isRefreshing && (
                    <span
                      aria-hidden="true"
                      style={{ animationDelay: `${idx * 75}ms` }}
                      className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-violet-500/15 to-transparent animate-ipo-wave"
                    />
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">
                      {card.label}
                    </span>
                    {card.dotColor && (
                      <span className={`w-2 h-2 rounded-full ${card.dotColor}`} />
                    )}
                  </div>
                  <div className="mt-2 flex items-baseline gap-2 flex-wrap">
                    <span className="font-mono text-xl font-semibold text-foreground tabular-nums">
                      {card.count}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      ₹{formatInr(Math.round(card.amountCr))} Cr
                    </span>
                  </div>
                </button>
              );
            })}
          </section>

          {/* Search & Filter Toolbar */}
          <section
            aria-label="Search and filter IPOs"
            className="flex flex-col lg:flex-row lg:items-center justify-between gap-3"
          >
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search IPO name or board..."
                  aria-label="Search IPOs"
                  className="w-full h-9 pl-9 pr-3 rounded-lg bg-surface border border-border text-base sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-violet-500/70"
                />
              </div>

              <div
                className="flex items-center gap-1.5 flex-wrap"
                role="group"
                aria-label="Filter IPOs"
              >
                {FILTER_CHIPS.map((chip) => {
                  const isActive = activeFilter === chip.value;
                  return (
                    <button
                      key={chip.value}
                      type="button"
                      onClick={() => setActiveFilter(chip.value)}
                      aria-pressed={isActive}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                        isActive
                          ? 'bg-violet-600/20 text-violet-300 border-violet-500/50'
                          : 'bg-surface text-muted-foreground border-border hover:text-foreground hover:border-zinc-700'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <span className="text-xs font-mono text-muted-foreground tabular-nums shrink-0">
              {filteredRows.length} {filteredRows.length === 1 ? 'record' : 'records'}
            </span>
          </section>

          {/* IPO Data Table */}
          <section
            aria-label="Live IPO GMP Table"
            className="relative rounded-xl bg-surface border border-border overflow-hidden"
          >
            {isRefreshing && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
              >
                <div className="h-full w-1/3 bg-gradient-to-r from-transparent via-violet-500/10 to-transparent animate-ipo-wave" />
              </div>
            )}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-background/60">
                    {SORTABLE_COLUMNS.map((col) => {
                      const isSorted = sortKey === col.key;
                      const alignClass =
                        col.align === 'right'
                          ? 'text-right'
                          : col.align === 'center'
                            ? 'text-center'
                            : 'text-left';
                      const justifyClass =
                        col.align === 'right'
                          ? 'justify-end'
                          : col.align === 'center'
                            ? 'justify-center'
                            : 'justify-start';
                      return (
                        <th
                          key={col.key}
                          className={`px-4 py-3 text-xs font-medium text-muted-foreground whitespace-nowrap ${alignClass}`}
                        >
                          <button
                            type="button"
                            onClick={() => handleSort(col.key)}
                            className={`inline-flex items-center gap-1 hover:text-foreground transition-colors ${justifyClass}`}
                          >
                            <span>{col.label}</span>
                            <ArrowUpDown
                              className={`w-3 h-3 ${
                                isSorted ? 'text-violet-400' : 'text-zinc-600'
                              }`}
                            />
                          </button>
                        </th>
                      );
                    })}
                    {DATE_COLUMNS.map((label) => (
                      <th
                        key={label}
                        className="px-4 py-3 text-xs font-medium text-muted-foreground whitespace-nowrap"
                      >
                        {label}
                      </th>
                    ))}
                    <th className="px-4 py-3 text-xs font-medium text-muted-foreground text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleSort('anchor')}
                        className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
                      >
                        <span>Anchor</span>
                        <ArrowUpDown
                          className={`w-3 h-3 ${
                            sortKey === 'anchor' ? 'text-violet-400' : 'text-zinc-600'
                          }`}
                        />
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/80">
                  {isLoading ? (
                    Array.from({ length: 6 }).map((_, idx) => (
                      <tr key={idx} className="animate-pulse">
                        <td colSpan={12} className="px-4 py-4">
                          <div className="h-4 rounded bg-zinc-800/70 w-full" />
                        </td>
                      </tr>
                    ))
                  ) : error ? (
                    <tr>
                      <td colSpan={12} className="px-4 py-12 text-center">
                        <div className="inline-flex flex-col items-center gap-3 max-w-md mx-auto">
                          <AlertCircle className="w-6 h-6 text-red-400" />
                          <p className="text-sm text-foreground-secondary">{error}</p>
                          <button
                            type="button"
                            onClick={() => {
                              setIsLoading(true);
                              void fetchAndApply(true);
                            }}
                            className="px-3.5 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-medium hover:bg-violet-500 transition-colors"
                          >
                            Try Again
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : filteredRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={12}
                        className="px-4 py-12 text-center text-sm text-muted-foreground"
                      >
                        No IPOs match your current filter. Try clearing the search or selecting All.
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((item, idx) => {
                      const hasPositiveGmp = item.gmp !== null && item.gmp > 0;
                      const gmpText =
                        item.gmp !== null
                          ? `₹${item.gmp} (${item.gmpPct.toFixed(2)}%)`
                          : '₹-- (0.00%)';

                      return (
                        <tr
                          key={item.id}
                          onClick={() => setSelectedIpoId(item.id)}
                          style={
                            isRefreshing
                              ? { transitionDelay: `${(idx % 10) * 35}ms` }
                              : undefined
                          }
                          className={`hover:bg-zinc-900/60 transition-all duration-300 cursor-pointer ${
                            isRefreshing ? 'opacity-60' : 'opacity-100'
                          }`}
                        >
                          <td className="px-4 py-3 min-w-[230px]">
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-medium text-foreground">
                                  {item.name}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap ${getStatusBadgeClass(
                                    item.status,
                                  )}`}
                                >
                                  {item.statusLabel}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-xs">
                                <span className="text-muted-foreground">
                                  {item.board}
                                </span>
                                {item.listedAt && (
                                  <span className="font-mono text-emerald-400 tabular-nums">
                                    {item.listedAt}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="flex flex-col items-end gap-0.5">
                              <span
                                className={`font-mono text-sm tabular-nums ${
                                  hasPositiveGmp
                                    ? 'text-emerald-400 font-medium'
                                    : 'text-muted-foreground'
                                }`}
                              >
                                {gmpText}
                              </span>
                              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                                {item.gmpLow} ↓ / {item.gmpHigh} ↑
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center whitespace-nowrap">
                            <FireRating rating={item.rating} />
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-sm text-foreground tabular-nums whitespace-nowrap">
                            {item.sub !== null ? `${item.sub.toFixed(2)}x` : '-'}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-sm text-foreground tabular-nums whitespace-nowrap">
                            {item.price !== null ? `₹${formatInr(item.price)}` : '-'}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-sm text-foreground tabular-nums whitespace-nowrap">
                            {item.sizeCr !== null ? `₹${item.sizeCr.toFixed(2)} Cr` : '-'}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-sm text-muted-foreground tabular-nums whitespace-nowrap">
                            {item.lot !== null ? formatInr(item.lot) : '-'}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-foreground tabular-nums whitespace-nowrap">
                            {item.open}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-foreground tabular-nums whitespace-nowrap">
                            {item.close}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                            {item.boa}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-foreground tabular-nums whitespace-nowrap">
                            {item.listing}
                          </td>
                          <td className="px-4 py-3 text-center whitespace-nowrap">
                            {item.anchor ? (
                              <CheckCircle2
                                className="w-4 h-4 text-emerald-400 inline-block"
                                aria-label="Anchor backed"
                              />
                            ) : (
                              <XCircle
                                className="w-4 h-4 text-zinc-600 inline-block"
                                aria-label="No anchor"
                              />
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Disclaimer & GMP Guide */}
          <footer className="flex flex-col gap-3 pb-10 text-xs text-muted-foreground">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <p>
                Disclaimer: Grey Market Premium (GMP) is an unofficial, unregulated indicator and does not guarantee listing performance. Live data sourced from{' '}
                <a
                  href={
                    dataSource === 'ipowatch.in'
                      ? 'https://ipowatch.in/ipo-grey-market-premium-latest-ipo-gmp/'
                      : 'https://www.investorgain.com/report/ipo-gmp-live/331/'
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-foreground-secondary hover:text-foreground underline underline-offset-2"
                >
                  {dataSource === 'ipowatch.in' ? 'IPO Watch' : 'InvestorGain'}
                </a>
                {isStale ? ' (cached)' : ''}.
              </p>
              <button
                type="button"
                onClick={() => setShowGmpInfo((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-violet-400 hover:text-violet-300 transition-colors self-start sm:self-auto shrink-0"
              >
                <Info className="w-3.5 h-3.5" />
                <span>{showGmpInfo ? 'Hide GMP guide' : 'What is GMP?'}</span>
              </button>
            </div>
            {showGmpInfo && (
              <div className="rounded-xl bg-surface border border-border p-4 text-xs text-foreground-secondary leading-relaxed">
                <strong className="text-foreground">Grey Market Premium (GMP)</strong> is the unofficial premium or discount at which IPO shares trade before their official NSE/BSE listing. For example, an IPO priced at ₹127 with a ₹40 GMP implies an estimated listing price of ₹167 (+31.50%).
              </div>
            )}
          </footer>
        </div>
      </main>

      <IpoDetailDrawer
        ipo={selectedIpo}
        isWatchlisted={selectedIpo ? watchlistedIds.has(selectedIpo.id) : false}
        onToggleWatchlist={handleToggleWatchlist}
        onClose={() => setSelectedIpoId(null)}
      />
    </div>
  );
}
