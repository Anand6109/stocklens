import * as React from 'react';
import { ExternalLink, Newspaper, ChevronDown, ChevronUp } from 'lucide-react';
import type { CompanyNews as CompanyNewsType } from '@/data/companies';

interface CompanyNewsProps {
  news: CompanyNewsType[];
  companyName?: string;
}

export function CompanyNews({ news, companyName }: CompanyNewsProps) {
  const [isExpanded, setIsExpanded] = React.useState(false);

  if (!news || news.length === 0) {
    return (
      <div className="py-12 px-4 text-center text-sm text-muted-foreground bg-surface/30 rounded-2xl border border-border flex flex-col items-center gap-2">
        <Newspaper className="w-6 h-6 text-muted-foreground/60" />
        <p>
          No recent news found specifically for{' '}
          <span className="text-foreground font-semibold">{companyName || 'this company'}</span>.
        </p>
        <span className="inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded bg-surface border border-border text-muted-foreground">
          NA
        </span>
      </div>
    );
  }

  // Display initial 4 news items unless expanded
  const displayedNews = isExpanded ? news : news.slice(0, 4);

  return (
    <div className="flex flex-col">
      {/* News Articles List */}
      <div className="flex flex-col divide-y divide-border/60 bg-surface/30 rounded-2xl border border-border/80 overflow-hidden">
        {displayedNews.map((item) => {
          const cardContent = (
            <>
              {/* Source & Timestamp */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
                  <Newspaper className="w-3.5 h-3.5 text-violet-400" aria-hidden="true" />
                  <span>{item.source}</span>
                  <span className="text-muted-foreground/60">•</span>
                  <span>{item.timeAgo}</span>
                </div>

                {item.linkUrl && (
                  <span
                    className="inline-flex items-center gap-1 text-xs text-violet-400 group-hover:text-violet-300 transition-colors p-1"
                    aria-hidden="true"
                  >
                    <span>Source</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>

              {/* News paragraphs */}
              <div className="flex flex-col gap-2 mt-1">
                {item.paragraphs.map((para, idx) => (
                  <p
                    key={idx}
                    className="text-sm sm:text-[15px] text-foreground/90 leading-relaxed font-normal"
                  >
                    {para}
                  </p>
                ))}
              </div>
            </>
          );

          return (
            <article key={item.id}>
              {item.linkUrl ? (
                <a
                  href={item.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-5 sm:p-6 hover:bg-surface/70 transition-colors duration-150 flex flex-col gap-2 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-500"
                  aria-label={`Read full article from ${item.source}`}
                >
                  {cardContent}
                </a>
              ) : (
                <div className="p-5 sm:p-6 flex flex-col gap-2">{cardContent}</div>
              )}
            </article>
          );
        })}
      </div>

      {/* "View More" button at end of news */}
      {news.length > 4 && (
        <div className="mt-4 pt-1">
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-400 hover:text-violet-300 transition-colors py-2 px-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 cursor-pointer"
            aria-expanded={isExpanded}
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
    </div>
  );
}
