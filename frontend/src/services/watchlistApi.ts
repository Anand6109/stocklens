// ─── Types ────────────────────────────────────────────────────────────────────

import { apiUrl } from '@/lib/api';

export interface WatchlistItem {
  ticker: string;
  name: string;
  addedAt: string;
}

export interface IpoWatchlistItem {
  ipoId: string;
  name: string;
  board: string;
  addedAt: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function authHeaders(token: string): HeadersInit {
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
}

// ─── API calls ────────────────────────────────────────────────────────────────

export async function getWatchlist(token: string): Promise<WatchlistItem[]> {
  const res = await fetch(apiUrl('/api/watchlist'), { headers: authHeaders(token) });
  if (!res.ok) throw new Error('Failed to fetch watchlist');
  const data = (await res.json()) as { watchlist: WatchlistItem[] };
  return data.watchlist ?? [];
}

export async function addToWatchlist(
  ticker: string,
  name: string,
  token: string,
): Promise<void> {
  const res = await fetch(apiUrl('/api/watchlist/add'), {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ ticker, name }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? 'Failed to add to watchlist');
  }
}

export async function removeFromWatchlist(
  ticker: string,
  token: string,
): Promise<void> {
  const res = await fetch(apiUrl('/api/watchlist/remove'), {
    method: 'DELETE',
    headers: authHeaders(token),
    body: JSON.stringify({ ticker }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? 'Failed to remove from watchlist');
  }
}

export async function getIpoWatchlist(token: string): Promise<IpoWatchlistItem[]> {
  const res = await fetch(apiUrl('/api/watchlist/ipos'), { headers: authHeaders(token) });
  if (!res.ok) throw new Error('Failed to fetch IPO watchlist');
  const data = (await res.json()) as { ipos: IpoWatchlistItem[] };
  return data.ipos ?? [];
}

export async function addIpoToWatchlist(
  ipoId: string,
  name: string,
  board: string,
  token: string,
): Promise<void> {
  const res = await fetch(apiUrl('/api/watchlist/ipos/add'), {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ ipoId, name, board }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? 'Failed to add IPO to watchlist');
  }
}

export async function removeIpoFromWatchlist(
  ipoId: string,
  token: string,
): Promise<void> {
  const res = await fetch(apiUrl('/api/watchlist/ipos/remove'), {
    method: 'DELETE',
    headers: authHeaders(token),
    body: JSON.stringify({ ipoId }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? 'Failed to remove IPO from watchlist');
  }
}

