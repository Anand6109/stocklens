import * as React from 'react';
import { SlidersHorizontal, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import type { CompanyEvent } from '@/data/companies';
import { cn } from '@/lib/utils';

interface CompanyEventsProps {
  events: CompanyEvent[];
  hideTabBar?: boolean;
}

export function CompanyEvents({ events }: CompanyEventsProps) {
  const [selectedFilter, setSelectedFilter] = React.useState<string>('all');
  const [showFilterMenu, setShowFilterMenu] = React.useState(false);
  const [isExpanded, setIsExpanded] = React.useState(false);

  // Filter events by category
  const filteredEvents = React.useMemo(() => {
    if (selectedFilter === 'all') return events;
    return events.filter((ev) => ev.category === selectedFilter);
  }, [events, selectedFilter]);

  // Display top 6 by default, or all if expanded
  const displayedEvents = isExpanded ? filteredEvents : filteredEvents.slice(0, 6);

  const filterOptions = [
    { id: 'all', label: 'All Events' },
    { id: 'result', label: 'Results' },
    { id: 'dividend', label: 'Dividends' },
    { id: 'meeting', label: 'Meetings' },
  ];

  return (
    <section aria-label="Corporate Events">
      {/* Year & Filter Bar */}
      <div className="relative flex items-center justify-between py-2 mb-4">
        <span className="font-display font-medium text-sm text-foreground-secondary tracking-wide">
          2026
        </span>

        {/* Filter Trigger Button */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowFilterMenu((prev) => !prev)}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border cursor-pointer',
              selectedFilter !== 'all' || showFilterMenu
                ? 'bg-violet-600/15 border-violet-500/50 text-violet-300'
                : 'bg-surface border-border text-foreground-secondary hover:text-foreground hover:border-muted',
            )}
            aria-expanded={showFilterMenu}
            aria-label="Filter events"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {selectedFilter === 'all'
                ? 'Filter'
                : filterOptions.find((f) => f.id === selectedFilter)?.label}
            </span>
            <ChevronDown className="w-3 h-3 ml-0.5 opacity-70" />
          </button>

          {/* Filter Dropdown Popover */}
          {showFilterMenu && (
            <div className="absolute right-0 mt-2 w-40 bg-surface border border-border rounded-xl shadow-xl z-20 py-1.5">
              {filterOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setSelectedFilter(opt.id);
                    setShowFilterMenu(false);
                  }}
                  className={cn(
                    'w-full text-left px-3.5 py-2 text-xs font-medium transition-colors flex items-center justify-between cursor-pointer',
                    selectedFilter === opt.id
                      ? 'text-violet-400 bg-violet-950/30'
                      : 'text-foreground-secondary hover:text-foreground hover:bg-background',
                  )}
                >
                  <span>{opt.label}</span>
                  {selectedFilter === opt.id && (
                    <span className="w-1.5 h-1.5 rounded-full bg-violet-400" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Events List */}
      <div className="flex flex-col divide-y divide-border/60 border border-border/80 bg-surface/40 rounded-2xl overflow-hidden">
        {displayedEvents.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground flex flex-col items-center gap-2">
            <p>No events found for this filter.</p>
            <span className="inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded bg-surface border border-border text-muted-foreground">
              NA
            </span>
          </div>
        ) : (
          displayedEvents.map((event) => {
            const rowContent = (
              <>
                {/* Left & Middle details */}
                <div className="flex items-center gap-4">
                  {/* Date Box */}
                  <div className="w-[52px] h-[54px] rounded-xl bg-surface border border-border flex flex-col items-center justify-center shrink-0 shadow-inner">
                    <span className="font-display font-bold text-base text-foreground leading-none">
                      {event.day}
                    </span>
                    <span className="text-[11px] text-muted-foreground font-medium uppercase mt-0.5">
                      {event.month}
                    </span>
                  </div>

                  {/* Event Name, Subtitle & Source Link */}
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center flex-wrap gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {event.title}
                      </span>
                      {event.badge && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-violet-950/80 text-violet-300 border border-violet-700/50">
                          {event.badge}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {event.subtitle}
                    </span>
                    {event.sourceUrl && (
                      <span
                        className="inline-flex items-center gap-1 text-[11px] text-violet-400 group-hover:text-violet-300 transition-colors mt-0.5 w-fit"
                        aria-hidden="true"
                      >
                        <span>Source: {event.sourceName || 'Announcement'}</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>
                </div>

                {/* Right Side Info (e.g. Dividend amounts) */}
                {event.rightValue && (
                  <div className="flex flex-col items-end shrink-0 pl-3">
                    <span className="font-display font-semibold text-sm text-foreground">
                      {event.rightValue}
                    </span>
                    {event.rightSubtext && (
                      <span className="text-[11px] text-muted-foreground">
                        {event.rightSubtext}
                      </span>
                    )}
                  </div>
                )}
              </>
            );

            return event.sourceUrl ? (
              <a
                key={event.id}
                href={event.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-4 sm:px-5 hover:bg-surface/90 transition-colors duration-150 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-500"
                aria-label={`Open source for ${event.title}`}
              >
                {rowContent}
              </a>
            ) : (
              <div
                key={event.id}
                className="flex items-center justify-between p-4 sm:px-5"
              >
                {rowContent}
              </div>
            );
          })
        )}
      </div>

      {/* "View More" toggle button */}
      {filteredEvents.length > 6 && (
        <div className="mt-4 pt-1">
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-400 hover:text-violet-300 transition-colors py-2 px-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 cursor-pointer"
          >
            <span>{isExpanded ? 'Show less' : 'View more'}</span>
            {isExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      )}
    </section>
  );
}
