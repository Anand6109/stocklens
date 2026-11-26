import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { SearchBar } from '@/components/search/SearchBar';
import { TrendingTags } from '@/components/search/TrendingTags';

const EASING = [0.22, 1, 0.36, 1] as const;
const DURATION = 0.55;

export function Hero() {
  const navigate = useNavigate();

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
        >
          <TrendingTags onSelect={handleTagSelect} />
        </motion.div>
      </div>
    </main>
  );
}
