import { apiUrl } from '@/lib/api';
import type { IpoItem } from '@/data/ipos';

export interface LiveIpoResponse {
  items: IpoItem[];
  fetchedAt: string;
  source?: string;
  stale?: boolean;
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
