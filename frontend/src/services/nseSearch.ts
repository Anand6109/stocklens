export interface NseStock {
  symbol: string;
  name: string;
  isin: string;
  series: string;
  price?: string;
  change?: string;
  isPositive?: boolean;
}

let cachedStocks: NseStock[] | null = null;
let loadingPromise: Promise<NseStock[]> | null = null;

/**
 * Asynchronously loads and caches the 2,620+ official NSE stocks database.
 * Keeps initial bundle size tiny and loads instantly on first keystroke.
 */
async function getOrLoadNseStocks(): Promise<NseStock[]> {
  if (cachedStocks) return cachedStocks;
  if (loadingPromise) return loadingPromise;

  loadingPromise = import('@/data/nseStocks.json').then((module) => {
    const rawList = module.default as Array<{ s: string; n: string; i: string; ser: string }>;

    cachedStocks = rawList.map((item) => {
      return {
        symbol: item.s,
        name: item.n,
        isin: item.i,
        series: item.ser,
        price: 'NA',
        change: 'NA',
        isPositive: false,
      };
    });

    return cachedStocks;
  });

  return loadingPromise;
}

// Prefetch database in background during idle time
if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
  window.requestIdleCallback(() => {
    getOrLoadNseStocks().catch(() => {});
  });
} else if (typeof window !== 'undefined') {
  setTimeout(() => {
    getOrLoadNseStocks().catch(() => {});
  }, 1000);
}

/**
 * Fast Levenshtein distance for typo tolerance
 */
function getEditDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 99;
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }
  return dp[m][n];
}

/**
 * Searches the official database of 2,620+ NSE stocks instantly
 */
export async function searchOfficialNseStocks(query: string, limit = 12): Promise<NseStock[]> {
  const cleanQ = query.trim().toLowerCase();
  if (cleanQ.length < 1) return [];

  const stocks = await getOrLoadNseStocks();

  // Special alias mapping for common short names and misspellings
  const aliases: Record<string, string> = {
    vednata: 'VEDL',
    vedanta: 'VEDL',
    relaince: 'RELIANCE',
    reliance: 'RELIANCE',
    tata: 'TATASTEEL',
    airtel: 'BHARTIARTL',
    sbi: 'SBIN',
    maruti: 'MARUTI',
    zomato: 'ZOMATO',
  };

  const exactMatches: NseStock[] = [];
  const symbolStartsMatches: NseStock[] = [];
  const nameStartsMatches: NseStock[] = [];
  const containsMatches: NseStock[] = [];
  const typoMatches: NseStock[] = [];

  const aliasTarget = aliases[cleanQ];

  for (const stock of stocks) {
    const sLower = stock.symbol.toLowerCase();
    const nLower = stock.name.toLowerCase();

    // 1. Direct symbol match or alias target
    if (sLower === cleanQ || (aliasTarget && stock.symbol === aliasTarget)) {
      exactMatches.push(stock);
      continue;
    }

    // 2. Symbol starts with query
    if (sLower.startsWith(cleanQ)) {
      symbolStartsMatches.push(stock);
      continue;
    }

    // 3. Name starts with query or word boundary starts with query
    if (nLower.startsWith(cleanQ) || nLower.includes(` ${cleanQ}`)) {
      nameStartsMatches.push(stock);
      continue;
    }

    // 4. Substring contains
    if (sLower.includes(cleanQ) || nLower.includes(cleanQ)) {
      containsMatches.push(stock);
      continue;
    }

    // 5. Typo tolerance on symbol or first name word
    if (cleanQ.length >= 4) {
      const firstWord = nLower.split(' ')[0];
      if (getEditDistance(cleanQ, sLower) <= 1 || getEditDistance(cleanQ, firstWord) <= 2) {
        typoMatches.push(stock);
      }
    }
  }

  // Combine by relevance priority
  const combined = [
    ...exactMatches,
    ...symbolStartsMatches,
    ...nameStartsMatches,
    ...containsMatches,
    ...typoMatches,
  ];

  // Deduplicate and slice
  const seen = new Set<string>();
  const results: NseStock[] = [];

  for (const item of combined) {
    if (!seen.has(item.symbol)) {
      seen.add(item.symbol);
      results.push(item);
      if (results.length >= limit) break;
    }
  }

  return results;
}

/**
 * Synchronous lookup if already loaded, or fallback check
 */
export function findOfficialNseStock(query: string): NseStock | undefined {
  const cleanQ = query.trim().toUpperCase().replace('.NS', '').replace('.BO', '');
  if (!cachedStocks) return undefined;
  return cachedStocks.find(
    (s) => s.symbol.toUpperCase() === cleanQ || s.name.toUpperCase().includes(cleanQ),
  );
}
