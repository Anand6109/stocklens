import { TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TrendingTag {
  label: string;
  ticker: string;
}

const TRENDING_TAGS: TrendingTag[] = [
  { label: 'Reliance', ticker: 'reliance' },
  { label: 'TCS', ticker: 'tcs' },
  { label: 'HDFC Bank', ticker: 'hdfcbank' },
  { label: 'Infosys', ticker: 'infy' },
];

interface TrendingTagsProps {
  onSelect?: (ticker: string) => void;
}

export function TrendingTags({ onSelect }: TrendingTagsProps) {
  return (
    <div className="flex flex-col items-center gap-3">
      {/* Label */}
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <TrendingUp className="w-3 h-3" aria-hidden="true" />
        <span>Trending searches</span>
      </div>

      {/* Pills */}
      <div
        className="flex flex-wrap justify-center gap-2"
        role="list"
        aria-label="Trending companies"
      >
        {TRENDING_TAGS.map(({ label, ticker }) => (
          <button
            key={ticker}
            type="button"
            role="listitem"
            onClick={() => onSelect?.(ticker)}
            className={cn(
              'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full',
              'text-xs font-medium text-foreground-secondary',
              'bg-surface border border-border',
              'hover:border-violet-600 hover:text-foreground',
              'transition-all duration-200 cursor-pointer',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500',
            )}
          >
            <TrendingUp className="w-3 h-3 text-violet-400" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
