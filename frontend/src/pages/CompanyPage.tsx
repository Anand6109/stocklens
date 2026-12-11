import * as React from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { motion } from 'motion/react';
import { Navbar } from '@/components/layout/Navbar';
import { SearchBar } from '@/components/search/SearchBar';
import { CompanyHeader } from '@/components/company/CompanyHeader';
import { CompanyMetrics } from '@/components/company/CompanyMetrics';
import { CompanyPriceChart } from '@/components/company/CompanyPriceChart';
import { CompanyFeedTabs } from '@/components/company/CompanyFeedTabs';
import { getCompanyByQuery, type CompanyData, type CompanyNews, type CompanyEvent } from '@/data/companies';
import { fetchLiveCompanyNews } from '@/services/newsApi';
import { fetchLiveStockFinancials } from '@/services/stockApi';

const EASING = [0.22, 1, 0.36, 1] as const;

export function CompanyPage() {
  const { ticker } = useParams<{ ticker?: string }>();
  const navigate = useNavigate();

  const [company, setCompany] = React.useState<CompanyData>(() =>
    getCompanyByQuery(ticker || 'vedanta'),
  );

  const [news, setNews] = React.useState<CompanyNews[]>([]);
  const [events, setEvents] = React.useState<CompanyEvent[]>([]);
  const [isLiveNews, setIsLiveNews] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(true);

  // Update initial company skeleton whenever route param changes
  React.useEffect(() => {
    if (ticker) {
      setIsLoading(true);
      const matched = getCompanyByQuery(ticker);
      setCompany(matched);
      setNews([]);
      setEvents([]);
    }
  }, [ticker]);

  // Update document title for SEO and browser tabs
  React.useEffect(() => {
    const label = company.ticker ? `${company.name} (${company.ticker})` : company.name;
    document.title = `${label} — StockLens`;
    return () => {
      document.title = 'StockLens — Research and Clarity';
    };
  }, [company.name, company.ticker]);

  // Fetch real-time stock metrics (Price, Market Cap, Screener 9 ratios) & live news/events
  React.useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    const metricsPromise = fetchLiveStockFinancials(company.name, company.ticker)
      .then((financials) => {
        if (!isMounted || !financials) return;
        setCompany((prev) => ({
          ...prev,
          name: financials.name || prev.name,
          bseCode: financials.bseCode && financials.bseCode !== 'NA' ? financials.bseCode : prev.bseCode,
          bseUrl: financials.bseUrl || prev.bseUrl,
          industry: financials.industry && financials.industry !== 'NA' ? financials.industry : prev.industry,
          currentPrice: financials.currentPrice,
          priceChange: financials.priceChange,
          priceChangePercent: financials.priceChangePercent,
          isPositive: financials.isPositive,
          priceDate: financials.priceDate,
          metrics: financials.metrics,
        }));
      })
      .catch((err) => {
        console.warn('Live financials fetch warning:', err);
      });

    const newsPromise = fetchLiveCompanyNews(company.name, company.ticker)
      .then((res) => {
        if (!isMounted) return;
        setNews(res.news);
        setEvents(res.extractedEvents);
        setIsLiveNews(res.isLive);
      })
      .catch((err) => {
        console.warn('Live news fetch warning:', err);
      });

    Promise.allSettled([metricsPromise, newsPromise]).finally(() => {
      if (isMounted) setIsLoading(false);
    });

    return () => {
      isMounted = false;
    };
  }, [company.id, company.name, company.ticker]);

  const handleSearch = (query: string) => {
    const q = query.trim();
    if (q) {
      navigate(`/company/${encodeURIComponent(q.toLowerCase())}`);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col min-w-[360px]">
      <Navbar />

      <main className="flex-1 pt-20 pb-16 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto w-full">
        {/* Navigation / Real-time Search Bar strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-foreground-secondary hover:text-foreground transition-colors group self-start sm:self-center"
          >
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
            <span>Back to home</span>
          </Link>

          {/* Quick in-page real-time search with floating dropdown */}
          <div className="w-full sm:w-80">
            <SearchBar
              placeholder="Search Indian stock (e.g. Vedanta, TCS)..."
              onSearch={handleSearch}
            />
          </div>
        </div>

        {/* Content Animation wrapper */}
        {isLoading ? (
          <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 text-center" role="status" aria-live="polite">
            <div className="w-10 h-10 border-[3px] border-violet-500 border-t-transparent rounded-full animate-spin" />
            <div>
              <p className="text-base font-semibold text-foreground">Fetching real-time market data for {company.name}</p>
              <p className="text-sm text-muted-foreground mt-1">Collecting live price, 9-ratio matrix, news & corporate events…</p>
            </div>
          </div>
        ) : (
          <motion.div
            key={company.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASING }}
            className="flex flex-col gap-2"
          >
            {/* 1. Header (Company Title, Price, BSE/NSE identifiers) */}
            <CompanyHeader company={company} />

            {/* 2. Key Metrics Card (Screener-style 9-ratio Matrix) */}
            <CompanyMetrics company={company} />

            {/* 3. Interactive Price & Volume Chart */}
            <CompanyPriceChart ticker={company.ticker} companyName={company.name} />

            {/* 4. News & Events Tabs Section (Filtered strictly for this company with recent on top) */}
            <CompanyFeedTabs
              news={news}
              events={events}
              companyName={company.name}
              isLive={isLiveNews}
              isLoading={isLoading}
            />
          </motion.div>
        )}
      </main>
    </div>
  );
}
