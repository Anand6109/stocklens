import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { SearchBar } from '@/components/search/SearchBar';
import { TrendingTags } from '@/components/search/TrendingTags';
import { fetchLiveIpoGmp } from '@/services/ipoApi';

const EASING = [0.22, 1, 0.36, 1] as const;
const DURATION = 0.55;

export function Hero() {
  const navigate = useNavigate();
  const [ipoSummary, setIpoSummary] = React.useState<{
    openCount: number;
    topName: string;
    topGmpPct: number;
  } | null>(null);

  React.useEffect(() => {
    let active = true;
    fetchLiveIpoGmp(false)
      .then((res) => {
        if (!active) return;
        const openNow = res.items.filter((i) => i.status === 'O' || i.status === 'CT');
        const withPositiveGmp = [...openNow]
          .filter((i) => i.gmpPct > 0)
          .sort((a, b) => b.gmpPct - a.gmpPct);
        const top = withPositiveGmp[0] ?? openNow[0];
        setIpoSummary({
          openCount: openNow.length,
          topName: top ? top.name : '',
          topGmpPct: top ? top.gmpPct : 0,
        });
      })
      .catch(() => {
        // Keep homepage minimal if IPO feed is unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (query: string) => {
    const trimmed = query.trim();
    if (trimmed) {
      navigate(`/company/${encodeURIComponent(trimmed.toLowerCase())}`);
    }
  };

  const handleTagSelect = (ticker: string) => {
    handleSearch(ticker);
  };

  return (
    <main
      className="flex flex-col items-center justify-center min-h-screen px-4 sm:px-6 lg:px-8 pt-14"
      aria-label="StockLens homepage"
    >
      <div className="w-full max-w-2xl mx-auto flex flex-col items-center gap-10 text-center">
        {/* Title */}
        <div className="flex flex-col items-center gap-3">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DURATION, ease: EASING, delay: 0 }}
            className="font-display font-bold text-foreground leading-[1.05] tracking-tight"
            style={{ fontSize: 'clamp(2.75rem, 10vw, 5.5rem)' }}
          >
            StockLens
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DURATION, ease: EASING, delay: 0.1 }}
            className="font-display text-foreground-secondary font-medium tracking-wide"
            style={{ fontSize: 'clamp(1rem, 3vw, 1.375rem)' }}
          >
            Research and Clarity.
          </motion.p>
        </div>

        {/* Search */}
        <motion.div
          className="w-full"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: DURATION, ease: EASING, delay: 0.25 }}
        >
          <SearchBar onSearch={handleSearch} />
        </motion.div>

        {/* Trending */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: DURATION, ease: EASING, delay: 0.4 }}
          className="flex flex-col items-center gap-4"
        >
          <TrendingTags onSelect={handleTagSelect} />

          {/* Live Open IPOs Snapshot */}
          <Link
            to="/ipos"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface border border-border hover:border-violet-500/50 text-xs text-foreground-secondary hover:text-foreground transition-colors group"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            {ipoSummary && ipoSummary.openCount > 0 ? (
              <span>
                <strong className="text-foreground font-medium">
                  {ipoSummary.openCount} Open {ipoSummary.openCount === 1 ? 'IPO' : 'IPOs'} Today
                </strong>
                {ipoSummary.topName && ipoSummary.topGmpPct > 0 && (
                  <span className="text-muted-foreground">
                    {' '}· Top GMP: {ipoSummary.topName} (+{ipoSummary.topGmpPct.toFixed(1)}%)
                  </span>
                )}
              </span>
            ) : (
              <span>Explore Live IPO GMP Tracker</span>
            )}
            <ArrowRight className="w-3.5 h-3.5 text-violet-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </Link>
        </motion.div>
      </div>
    </main>
  );
}
