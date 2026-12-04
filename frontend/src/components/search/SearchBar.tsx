import * as React from 'react';
import { Search, Loader2, X, ArrowUpRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { searchIndianStocks, type StockSearchResult } from '@/services/stockApi';
import { cn } from '@/lib/utils';

interface SearchBarProps {
  className?: string;
  placeholder?: string;
  autoFocus?: boolean;
  onSearch?: (query: string) => void;
  onSelectStock?: (stock: StockSearchResult) => void;
}

export function SearchBar({
  className,
  placeholder = 'Search for a company (e.g. Reliance, TCS, INFY)...',
  autoFocus = false,
  onSearch,
  onSelectStock,
}: SearchBarProps) {
  const navigate = useNavigate();

  const [query, setQuery] = React.useState('');
  const [results, setResults] = React.useState<StockSearchResult[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isOpen, setIsOpen] = React.useState(false);
  const [selectedIndex, setSelectedIndex] = React.useState(-1);

  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  // Debounced search query
  React.useEffect(() => {
    const trimmed = query.trim();

    if (trimmed.length < 1) {
      setResults([]);
      setIsLoading(false);
      setIsOpen(false);
      return;
    }

    setIsLoading(true);
    setIsOpen(true);

    const timer = setTimeout(async () => {
      try {
        const matches = await searchIndianStocks(trimmed);
        setResults(matches);
        setSelectedIndex(-1);
      } catch (err) {
        console.error('Error querying Indian stock search API:', err);
        setResults([]);
      } finally {
        setIsLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  // Click outside to close floating dropdown
  React.useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const resetSearchState = () => {
    setQuery('');
    setResults([]);
    setSelectedIndex(-1);
    setIsOpen(false);
  };

  const handleSelect = (stock: StockSearchResult) => {
    const cleanSym = stock.symbol.replace('.NS', '').replace('.BO', '');
    resetSearchState();

    if (onSelectStock) {
      onSelectStock(stock);
    } else if (onSearch) {
      onSearch(cleanSym);
    } else {
      navigate(`/company/${encodeURIComponent(cleanSym.toLowerCase())}`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || results.length === 0) {
      if (e.key === 'Enter') {
        e.preventDefault();
        const trimmed = query.trim();
        if (trimmed) {
          resetSearchState();
          if (onSearch) onSearch(trimmed);
          else navigate(`/company/${encodeURIComponent(trimmed.toLowerCase())}`);
        }
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < results.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : results.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex < results.length) {
        handleSelect(results[selectedIndex]);
      } else if (results.length > 0) {
        handleSelect(results[0]);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const clearInput = () => {
    setQuery('');
    setResults([]);
    setIsOpen(false);
    inputRef.current?.focus();
  };

  return (
    <div
      ref={containerRef}
      className={cn('relative w-full max-w-xl mx-auto', className)}
      role="combobox"
      aria-expanded={isOpen}
      aria-haspopup="listbox"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = query.trim();
          if (trimmed) {
            resetSearchState();
            if (onSearch) onSearch(trimmed);
            else navigate(`/company/${encodeURIComponent(trimmed.toLowerCase())}`);
          }
        }}
        role="search"
      >
        <label htmlFor="company-search" className="sr-only">
          Search for an Indian company or stock ticker
        </label>

        <div className="relative group">
          {/* Search or Loading Icon */}
          <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none text-muted-foreground group-focus-within:text-violet-400 transition-colors">
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-violet-400" aria-hidden="true" />
            ) : (
              <Search className="w-4 h-4" aria-hidden="true" />
            )}
          </div>

          <input
            ref={inputRef}
            id="company-search"
            type="search"
            autoComplete="off"
            autoCorrect="off"
            autoFocus={autoFocus}
            spellCheck={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => {
              if (query.trim().length >= 1) setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className={cn(
              'w-full h-12 pl-11 pr-10 rounded-xl text-base sm:text-sm',
              'bg-surface border border-border',
              'text-foreground placeholder:text-muted-foreground',
              'transition-all duration-200 shadow-sm',
              'hover:border-muted focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600',
              isOpen && 'rounded-b-none border-b-transparent',
            )}
          />

          {/* Clear button */}
          {query && (
            <button
              type="button"
              onClick={clearInput}
              aria-label="Clear search input"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </form>

      {/* Floating Dropdown List */}
      {isOpen && query.trim().length >= 1 && (
        <div
          role="listbox"
          aria-label="Indian stock suggestions"
          className={cn(
            'absolute left-0 right-0 top-full z-50',
            'bg-surface border border-t-0 border-border rounded-b-xl shadow-2xl',
            'max-h-80 overflow-y-auto divide-y divide-border/50',
          )}
        >
          {isLoading && results.length === 0 ? (
            <div className="p-4 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-violet-400" />
              <span>Querying real-time Indian stock market API...</span>
            </div>
          ) : results.length === 0 ? (
            <div className="p-4 text-center text-xs text-muted-foreground">
              No matching Indian companies found for &quot;
              <span className="text-foreground font-medium">{query}</span>&quot;.
            </div>
          ) : (
            results.map((stock, index) => {
              const isSelected = index === selectedIndex;
              return (
                <div
                  key={`${stock.symbol}-${index}`}
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(stock)}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={cn(
                    'p-3 sm:px-4 sm:py-3 flex items-center justify-between gap-3 cursor-pointer transition-colors',
                    isSelected
                      ? 'bg-violet-950/40 text-foreground'
                      : 'hover:bg-surface/80 text-foreground-secondary hover:text-foreground',
                  )}
                >
                  {/* Left: Ticker & Name */}
                  <div className="flex flex-col min-w-0 pr-2">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-sm text-foreground tracking-tight">
                        {stock.symbol}
                      </span>
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-background border border-border text-muted-foreground">
                        {stock.exchange}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground truncate max-w-[240px] sm:max-w-sm mt-0.5">
                      {stock.name}
                    </span>
                  </div>

                  {/* Right: Clean View action */}
                  <div className="flex items-center gap-1 shrink-0 pl-2">
                    <span
                      className={cn(
                        'text-xs font-medium transition-colors',
                        isSelected ? 'text-violet-400' : 'text-muted-foreground',
                      )}
                    >
                      View
                    </span>
                    <ArrowUpRight
                      className={cn(
                        'w-3.5 h-3.5 transition-colors',
                        isSelected ? 'text-violet-400' : 'text-muted-foreground',
                      )}
                      aria-hidden="true"
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
