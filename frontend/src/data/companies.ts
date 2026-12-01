import { POPULAR_INDIAN_STOCKS } from './indianStocks';
import { findOfficialNseStock } from '@/services/nseSearch';

export interface FinancialMetric {
  label: string;
  value: string;
}

export interface CompanyEvent {
  id: string;
  day: string;
  month: string;
  year: number;
  dateTimestamp?: number;
  title: string;
  badge?: string;
  badgeType?: 'upcoming' | 'completed' | 'neutral';
  subtitle: string;
  rightValue?: string;
  rightSubtext?: string;
  category: 'result' | 'dividend' | 'meeting' | 'announcement';
  sourceName?: string;
  sourceUrl?: string;
}

export interface CompanyNews {
  id: string;
  source: string;
  timeAgo: string;
  publishedAt?: string;
  title?: string;
  paragraphs: string[];
  linkUrl?: string;
}

export interface CompanyData {
  id: string;
  name: string;
  ticker: string;
  bseCode: string;
  bseUrl?: string;
  nseCode: string;
  exchange: string;
  currentPrice: string;
  priceChange: string;
  priceChangePercent: string;
  isPositive: boolean;
  priceDate: string;
  logoUrl?: string;
  about?: string;
  industry?: string;
  metrics: {
    marketCap: string;
    currentPrice: string;
    highLow: string;
    stockPE: string;
    bookValue: string;
    dividendYield: string;
    roce: string;
    roe: string;
    faceValue: string;
  };
  events: CompanyEvent[];
  news: CompanyNews[];
}

export const DEFAULT_NA_METRICS = {
  marketCap: 'NA',
  currentPrice: 'NA',
  highLow: 'NA',
  stockPE: 'NA',
  bookValue: 'NA',
  dividendYield: 'NA',
  roce: 'NA',
  roe: 'NA',
  faceValue: 'NA',
};

export const COMPANIES_DATA: Record<string, CompanyData> = {
  vedanta: {
    id: 'vedanta',
    name: 'Vedanta Ltd',
    ticker: 'VEDL',
    bseCode: 'NA',
    nseCode: 'VEDL',
    exchange: 'NSE / BSE',
    currentPrice: 'NA',
    priceChange: 'NA',
    priceChangePercent: 'NA',
    isPositive: false,
    priceDate: 'NA',
    industry: 'Metals & Mining - Diversified',
    metrics: { ...DEFAULT_NA_METRICS },
    events: [],
    news: [],
  },
  tatasteel: {
    id: 'tatasteel',
    name: 'Tata Steel Ltd',
    ticker: 'TATASTEEL',
    bseCode: 'NA',
    nseCode: 'TATASTEEL',
    exchange: 'NSE / BSE',
    currentPrice: 'NA',
    priceChange: 'NA',
    priceChangePercent: 'NA',
    isPositive: false,
    priceDate: 'NA',
    industry: 'Steel & Heavy Metals',
    metrics: { ...DEFAULT_NA_METRICS },
    events: [],
    news: [],
  },
  wipro: {
    id: 'wipro',
    name: 'Wipro Ltd',
    ticker: 'WIPRO',
    bseCode: 'NA',
    nseCode: 'WIPRO',
    exchange: 'NSE / BSE',
    currentPrice: 'NA',
    priceChange: 'NA',
    priceChangePercent: 'NA',
    isPositive: false,
    priceDate: 'NA',
    industry: 'Information Technology & Consulting',
    metrics: { ...DEFAULT_NA_METRICS },
    events: [],
    news: [],
  },
  reliance: {
    id: 'reliance',
    name: 'Reliance Industries Ltd',
    ticker: 'RELIANCE',
    bseCode: 'NA',
    nseCode: 'RELIANCE',
    exchange: 'NSE / BSE',
    currentPrice: 'NA',
    priceChange: 'NA',
    priceChangePercent: 'NA',
    isPositive: false,
    priceDate: 'NA',
    industry: 'Oil & Gas Refining & Marketing',
    metrics: { ...DEFAULT_NA_METRICS },
    events: [],
    news: [],
  },
  tcs: {
    id: 'tcs',
    name: 'Tata Consultancy Services Ltd',
    ticker: 'TCS',
    bseCode: 'NA',
    nseCode: 'TCS',
    exchange: 'NSE / BSE',
    currentPrice: 'NA',
    priceChange: 'NA',
    priceChangePercent: 'NA',
    isPositive: false,
    priceDate: 'NA',
    industry: 'Information Technology',
    metrics: { ...DEFAULT_NA_METRICS },
    events: [],
    news: [],
  },
};

/**
 * Retrieves company profile strictly tailored for the requested query or ticker.
 * All hardcoded metrics/prices are set to "NA" and feeds to empty arrays.
 */
export function getCompanyByQuery(query: string): CompanyData {
  const cleanQ = query.trim();
  const normalized = cleanQ.toLowerCase().replace('.ns', '').replace('.bo', '');

  // 1. Direct match in static COMPANIES_DATA
  if (COMPANIES_DATA[normalized]) {
    return { ...COMPANIES_DATA[normalized] };
  }

  // 2. Check aliases / ticker in static COMPANIES_DATA
  if (['vedl', 'vedanta', 'vednata'].includes(normalized)) {
    return { ...COMPANIES_DATA['vedanta'] };
  }
  if (['tatasteel', 'tata steel', 'steel'].includes(normalized)) {
    return { ...COMPANIES_DATA['tatasteel'] };
  }
  if (['wipro', 'wip'].includes(normalized)) {
    return { ...COMPANIES_DATA['wipro'] };
  }
  if (['ril', 'reliance', 'jio'].includes(normalized)) {
    return { ...COMPANIES_DATA['reliance'] };
  }
  if (['tcs', 'tata consultancy'].includes(normalized)) {
    return { ...COMPANIES_DATA['tcs'] };
  }

  const staticMatch = Object.values(COMPANIES_DATA).find(
    (c) =>
      c.id.includes(normalized) ||
      c.name.toLowerCase().includes(normalized) ||
      c.ticker.toLowerCase() === normalized,
  );
  if (staticMatch) return { ...staticMatch };

  // 3. Search in POPULAR_INDIAN_STOCKS directory
  const stockMatch = POPULAR_INDIAN_STOCKS.find((s) => {
    const sym = s.symbol.toLowerCase().replace('.ns', '').replace('.bo', '');
    const name = s.name.toLowerCase();
    const aliases = s.aliases || [];
    return (
      sym === normalized ||
      name.includes(normalized) ||
      normalized.includes(sym) ||
      aliases.some((a) => a.toLowerCase() === normalized || a.toLowerCase().includes(normalized))
    );
  });

  if (stockMatch) {
    const sym = stockMatch.symbol.replace('.NS', '').replace('.BO', '');
    return {
      id: sym.toLowerCase(),
      name: stockMatch.name,
      ticker: sym,
      bseCode: 'NA',
      nseCode: sym,
      exchange: 'NSE / BSE',
      currentPrice: 'NA',
      priceChange: 'NA',
      priceChangePercent: 'NA',
      isPositive: false,
      priceDate: 'NA',
      industry: stockMatch.sector || 'NA',
      metrics: { ...DEFAULT_NA_METRICS },
      events: [],
      news: [],
    };
  }

  // 4. Check Official NSE Stock Database
  const official = findOfficialNseStock(cleanQ);
  if (official) {
    return {
      id: official.symbol.toLowerCase(),
      name: official.name,
      ticker: official.symbol,
      bseCode: 'NA',
      nseCode: official.symbol,
      exchange: 'NSE',
      currentPrice: 'NA',
      priceChange: 'NA',
      priceChangePercent: 'NA',
      isPositive: false,
      priceDate: 'NA',
      industry: 'NA',
      metrics: { ...DEFAULT_NA_METRICS },
      events: [],
      news: [],
    };
  }

  // 5. Fallback for any other Indian stock ticker/company queried by user
  const cleanTicker = cleanQ.toUpperCase().replace('.NS', '').replace('.BO', '');
  const companyTitle =
    cleanQ.length <= 5
      ? `${cleanTicker} Ltd`
      : cleanQ
          .split(' ')
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          .join(' ');

  return {
    id: cleanTicker.toLowerCase(),
    name: companyTitle,
    ticker: cleanTicker,
    bseCode: 'NA',
    nseCode: cleanTicker,
    exchange: 'NSE / BSE',
    currentPrice: 'NA',
    priceChange: 'NA',
    priceChangePercent: 'NA',
    isPositive: false,
    priceDate: 'NA',
    industry: 'NA',
    metrics: { ...DEFAULT_NA_METRICS },
    events: [],
    news: [],
  };
}
