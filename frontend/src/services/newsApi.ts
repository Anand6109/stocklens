import type { CompanyNews, CompanyEvent } from '@/data/companies';
import { apiUrl } from '@/lib/api';

export interface FetchCompanyNewsResult {
  news: CompanyNews[];
  extractedEvents: CompanyEvent[];
  isLive: boolean;
  searchUnavailable?: boolean;
}

/** Collect stock-specific headlines through the backend's public news search agent. */
export async function fetchLiveCompanyNews(
  companyName: string,
  ticker: string,
  fallbackNews: CompanyNews[] = [],
  fallbackEvents: CompanyEvent[] = [],
): Promise<FetchCompanyNewsResult> {
  try {
    const params = new URLSearchParams({ name: companyName, ticker });
    const response = await fetch(apiUrl(`/api/research?${params}`), { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`Research returned ${response.status}`);
    const result = await response.json() as { news?: CompanyNews[]; events?: CompanyEvent[] };
    const news = Array.isArray(result.news) ? result.news : [];
    const extractedEvents = Array.isArray(result.events) ? result.events : [];
    return {
      news: news.length ? news : [...fallbackNews],
      extractedEvents: [...extractedEvents, ...fallbackEvents],
      isLive: news.length > 0,
    };
  } catch (error) {
    console.warn(`Public news search unavailable for ${companyName}:`, error);
    return { news: [...fallbackNews], extractedEvents: [...fallbackEvents], isLive: false, searchUnavailable: true };
  }
}
