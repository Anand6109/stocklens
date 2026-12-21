import { apiUrl } from '@/lib/api';
import type { IpoItem } from '@/data/ipos';

export interface LiveIpoResponse {
  items: IpoItem[];
  fetchedAt: string;
  source?: string;
  stale?: boolean;
}

export interface DailyGmpItem {
  date: string;
  price: number | null;
  gmp: number;
  estListing: number | null;
  estPct: number;
  change: number | null;
}

export interface IpoGmpHistoryResponse {
  id: string;
  items: DailyGmpItem[];
  fetchedAt: string;
  source?: string;
  cached?: boolean;
}

export interface SubscriptionCategoryRow {
  key: string;
  label: string;
  subscription: number;
  shares: number;
  lots: number | null;
  pctOfTotal: number;
  isSubRow: boolean;
}

export interface IpoSubscriptionResponse {
  id: string;
  bidDate: string | null;
  rows: SubscriptionCategoryRow[];
  overall: SubscriptionCategoryRow | null;
  fetchedAt: string;
  source?: string;
  cached?: boolean;
}

/**
 * Fetches live IPO GMP data from the StockLens backend (/api/ipos).
 */
export async function fetchLiveIpoGmp(forceRefresh = false): Promise<LiveIpoResponse> {
  const endpoint = forceRefresh ? '/api/ipos?refresh=true' : '/api/ipos';
  const response = await fetch(apiUrl(endpoint));

  if (!response.ok) {
    let message = `Failed to load live IPO GMP (HTTP ${response.status})`;
    try {
      const errBody = (await response.json()) as { error?: string };
      if (errBody.error) {
        message = errBody.error;
      }
    } catch {
      // Keep default HTTP error message
    }
    throw new Error(message);
  }

  return (await response.json()) as LiveIpoResponse;
}

/**
 * Fetches real-time day-wise GMP history for a single IPO (/api/ipos/history).
 */
export async function fetchIpoGmpHistory(
  ipo: Pick<IpoItem, 'id' | 'sourceUrl' | 'price'>,
  signal?: AbortSignal,
): Promise<IpoGmpHistoryResponse> {
  const params = new URLSearchParams({ id: ipo.id });
  if (ipo.sourceUrl) params.set('sourceUrl', ipo.sourceUrl);
  if (ipo.price !== null) params.set('price', String(ipo.price));

  const response = await fetch(apiUrl(`/api/ipos/history?${params.toString()}`), { signal });
  if (!response.ok) {
    let message = `Failed to load daily GMP history (HTTP ${response.status})`;
    try {
      const errBody = (await response.json()) as { error?: string };
      if (errBody.error) message = errBody.error;
    } catch {
      // Keep default HTTP error message
    }
    throw new Error(message);
  }

  return (await response.json()) as IpoGmpHistoryResponse;
}

/**
 * Fetches live category-wise IPO subscription breakdown (/api/ipos/subscription).
 */
export async function fetchIpoSubscription(
  ipo: Pick<IpoItem, 'id' | 'sourceUrl' | 'lot'>,
  signal?: AbortSignal,
  forceRefresh = true,
): Promise<IpoSubscriptionResponse> {
  const params = new URLSearchParams({ id: ipo.id });
  if (ipo.sourceUrl) params.set('sourceUrl', ipo.sourceUrl);
  if (ipo.lot !== null) params.set('lot', String(ipo.lot));
  if (forceRefresh) params.set('refresh', 'true');

  const response = await fetch(apiUrl(`/api/ipos/subscription?${params.toString()}`), {
    signal,
  });
  if (!response.ok) {
    let message = `Failed to load subscription data (HTTP ${response.status})`;
    try {
      const errBody = (await response.json()) as { error?: string };
      if (errBody.error) message = errBody.error;
    } catch {
      // Keep default HTTP error message
    }
    throw new Error(message);
  }

  return (await response.json()) as IpoSubscriptionResponse;
}
