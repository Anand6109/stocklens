export type IpoStatus = 'U' | 'O' | 'CT' | 'C' | 'L';

export type IpoFilter = 'all' | 'active-gmp' | 'Mainboard' | 'SME' | IpoStatus;

export type IpoSortKey = 'name' | 'gmp' | 'rating' | 'sub' | 'price' | 'size' | 'lot' | 'anchor';

export interface IpoItem {
  id: string;
  name: string;
  board: 'Mainboard' | 'NSE SME' | 'BSE SME' | 'SME';
  status: IpoStatus;
  statusLabel: string;
  gmp: number | null;
  gmpPct: number;
  gmpLow: number;
  gmpHigh: number;
  rating: number;
  sub: number | null;
  price: number | null;
  sizeCr: number | null;
  lot: number | null;
  open: string;
  close: string;
  boa: string;
  listing: string;
  updated: string;
  anchor: boolean;
  listedAt: string | null;
  sourceUrl?: string;
}

export function formatInr(value: number): string {
  return value.toLocaleString('en-IN');
}

export function getStatusBadgeClass(status: IpoStatus): string {
  switch (status) {
    case 'O':
      return 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30';
    case 'CT':
      return 'bg-amber-500/15 text-amber-400 border border-amber-500/30';
    case 'C':
      return 'bg-red-500/15 text-red-400 border border-red-500/30';
    case 'L':
      return 'bg-violet-500/15 text-violet-300 border border-violet-500/30';
    case 'U':
    default:
      return 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30';
  }
}

export interface IpoRecommendation {
  verdict: string;
  badgeClass: string;
  reasons: string[];
}

export function getIpoRecommendation(ipo: IpoItem): IpoRecommendation {
  const reasons: string[] = [];

  if (ipo.gmp !== null && ipo.gmp > 0) {
    reasons.push(`GMP of ₹${ipo.gmp} implies +${ipo.gmpPct.toFixed(2)}% listing gain`);
  } else if (ipo.gmp !== null && ipo.gmp <= 0) {
    reasons.push(`Flat/negative GMP (₹${ipo.gmp}, ${ipo.gmpPct.toFixed(2)}%)`);
  } else {
    reasons.push('Grey market premium not active yet');
  }

  if (ipo.sub !== null) {
    reasons.push(`Subscription demand at ${ipo.sub.toFixed(2)}x`);
  }

  reasons.push(
    ipo.anchor
      ? `Anchor-backed issue · ${ipo.rating}/5 rating`
      : `No anchor backing · ${ipo.rating}/5 rating`,
  );

  if (ipo.status === 'L') {
    return {
      verdict: 'Already Listed',
      badgeClass: 'bg-violet-500/15 text-violet-300 border border-violet-500/30',
      reasons: ipo.listedAt ? [`Listed at ${ipo.listedAt}`, ...reasons.slice(0, 2)] : reasons,
    };
  }

  if (ipo.gmpPct > 15) {
    return {
      verdict: 'Apply',
      badgeClass: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30',
      reasons,
    };
  }

  if (ipo.gmpPct >= 5) {
    return {
      verdict: 'Neutral',
      badgeClass: 'bg-amber-500/15 text-amber-400 border border-amber-500/30',
      reasons,
    };
  }

  return {
    verdict: 'Avoid',
    badgeClass: 'bg-red-500/15 text-red-400 border border-red-500/30',
    reasons,
  };
}
