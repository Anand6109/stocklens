import * as React from 'react';
import { Newspaper, Calendar, Columns2, Radio } from 'lucide-react';
import { CompanyNews } from '@/components/company/CompanyNews';
import { CompanyEvents } from '@/components/company/CompanyEvents';
import type { CompanyNews as CompanyNewsType, CompanyEvent } from '@/data/companies';
import { cn } from '@/lib/utils';

interface CompanyFeedTabsProps {
  news: CompanyNewsType[];
  events: CompanyEvent[];
  companyName?: string;
  isLive?: boolean;
  isLoading?: boolean;
}

type TabType = 'news' | 'events' | 'split';

export function CompanyFeedTabs({
  news,
  events,
  companyName,
  isLive = false,
  isLoading = false,
}: CompanyFeedTabsProps) {
  const [activeTab, setActiveTab] = React.useState<TabType>('news');

  return (
    <section className="mt-10" aria-label="Company News and Events">
      {/* Top Tab Bar (Matching Reference Screenshot) */}
      <div className="border-b border-border flex items-center justify-between pb-0 mb-6">
        <div className="flex items-center gap-6 sm:gap-8">
          {/* News Tab */}
          <button
            type="button"
            onClick={() => setActiveTab('news')}
            className={cn(
              'pb-3 font-display font-semibold text-base transition-colors relative flex items-center gap-2 cursor-pointer',
              activeTab === 'news'
                ? 'text-foreground'
                : 'text-muted-foreground hover:text-foreground-secondary',
            )}
            aria-selected={activeTab === 'news'}
          >
            <Newspaper className="w-4 h-4 text-violet-400" />
            <span>News</span>
            {activeTab === 'news' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-foreground rounded-t-full" />
            )}
          </button>

          {/* Events Tab */}
          <button
            type="button"
            onClick={() => setActiveTab('events')}
            className={cn(
              'pb-3 font-display font-semibold text-base transition-colors relative flex items-center gap-2 cursor-pointer',
              activeTab === 'events'
                ? 'text-foreground'
                : 'text-muted-foreground hover:text-foreground-secondary',
            )}
            aria-selected={activeTab === 'events'}
          >
            <Calendar className="w-4 h-4 text-violet-400" />
            <span>Events</span>
            {activeTab === 'events' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-foreground rounded-t-full" />
            )}
          </button>
        </div>

        {/* Live indicator & Desktop Side-by-Side Split View Toggle */}
        <div className="flex items-center gap-3">
          {isLive && (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-950/60 text-emerald-400 border border-emerald-800/40">
              <Radio className="w-2.5 h-2.5 animate-pulse" />
              <span>Web search</span>
            </span>
          )}

          <div className="hidden lg:flex items-center">
            <button
              type="button"
              onClick={() => setActiveTab((curr) => (curr === 'split' ? 'news' : 'split'))}
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer',
                activeTab === 'split'
                  ? 'bg-violet-600/15 border-violet-500/50 text-violet-300'
                  : 'bg-surface border-border text-muted-foreground hover:text-foreground',
              )}
              title="Toggle side-by-side view on desktop"
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span>{activeTab === 'split' ? 'Tabbed view' : 'Side by side'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tab Panels */}
      <div>
        {isLoading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground bg-surface/30 rounded-2xl border border-border">
            <div className="w-5 h-5 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
            <span>Loading updates for {companyName || 'company'}...</span>
          </div>
        ) : (
          <>
            {activeTab === 'news' && <CompanyNews news={news} companyName={companyName} />}

            {activeTab === 'events' && <CompanyEvents events={events} />}

            {/* Desktop Split view (both news & events beside each other) */}
            {activeTab === 'split' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                <div>
                  <h3 className="font-display font-semibold text-sm text-foreground-secondary mb-3 flex items-center gap-2">
                    <Newspaper className="w-4 h-4 text-violet-400" />
                    Latest News (Recent on top)
                  </h3>
                  <CompanyNews news={news} companyName={companyName} />
                </div>

                <div>
                  <h3 className="font-display font-semibold text-sm text-foreground-secondary mb-1 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-violet-400" />
                    Corporate Events & Filings (Recent on top)
                  </h3>
                  <CompanyEvents events={events} />
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
