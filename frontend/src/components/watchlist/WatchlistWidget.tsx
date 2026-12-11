import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, X, ChevronUp, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  getWatchlist,
  removeFromWatchlist,
  type WatchlistItem,
} from '@/services/watchlistApi';

export function WatchlistWidget() {
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [open, setOpen] = React.useState(false);
  const [items, setItems] = React.useState<WatchlistItem[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [removingTicker, setRemovingTicker] = React.useState<string | null>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const openWatchlist = React.useCallback(() => {
    if (!token) return;
    setLoading(true);
    getWatchlist(token)
      .then((data) => setItems(data))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
    setOpen(true);
  }, [token]);

  React.useEffect(() => {
    const onOpenEvent = () => openWatchlist();
    window.addEventListener('stocklens:open-watchlist', onOpenEvent);
    return () => window.removeEventListener('stocklens:open-watchlist', onOpenEvent);
  }, [openWatchlist]);

  React.useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  // Don't render at all when not logged in
  if (!user || !token) return null;

  // Fetch watchlist when popup opens
  const handleToggle = () => {
    if (!open) {
      openWatchlist();
    } else {
      setOpen(false);
    }
  };

  const handleRemove = async (ticker: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!token) return;
    setRemovingTicker(ticker);
    try {
      await removeFromWatchlist(ticker, token);
      setItems((prev) => prev.filter((i) => i.ticker !== ticker));
    } catch {
      // silently fail — user can retry
    } finally {
      setRemovingTicker(null);
    }
  };

  return (
    <div ref={containerRef} className="fixed bottom-6 left-6 z-40">
      {/* Upward popup list */}
      {open && (
        <div className="absolute bottom-full mb-3 left-0 w-72 bg-[#111113] border border-border rounded-xl shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <span className="text-sm font-semibold text-foreground font-display">
              Favourite Stocks
            </span>
            <button
              onClick={() => setOpen(false)}
              className="text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded"
              aria-label="Close watchlist"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="max-h-72 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground text-sm">
                <Loader2 className="w-4 h-4 animate-spin" />
                Loading…
              </div>
            ) : items.length === 0 ? (
              <p className="text-center text-sm text-muted-foreground py-8 px-4">
                No stocks saved yet. Search for a stock and add it.
              </p>
            ) : (
              <ul>
                {items.map((item) => (
                  <li
                    key={item.ticker}
                    className="flex items-center justify-between gap-2 px-4 py-3 hover:bg-white/5 cursor-pointer transition-colors border-b border-border/50 last:border-b-0"
                    onClick={() => {
                      setOpen(false);
                      navigate(`/company/${item.ticker}`);
                    }}
                  >
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-sm font-medium text-foreground truncate">
                        {item.name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {item.ticker}
                      </span>
                    </div>
                    <button
                      onClick={(e) => handleRemove(item.ticker, e)}
                      disabled={removingTicker === item.ticker}
                      className="shrink-0 text-muted-foreground hover:text-red-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded disabled:opacity-50"
                      aria-label={`Remove ${item.name} from watchlist`}
                    >
                      {removingTicker === item.ticker ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <X className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Trigger pill */}
      <button
        onClick={handleToggle}
        className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold shadow-lg shadow-violet-900/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        aria-expanded={open}
        aria-haspopup="true"
      >
        <Star className="w-3.5 h-3.5 fill-white" aria-hidden="true" />
        Favourite Stocks
        <ChevronUp
          className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
    </div>
  );
}

