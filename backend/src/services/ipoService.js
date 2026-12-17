const INVESTORGAIN_PAGE_URL = 'https://www.investorgain.com/report/ipo-gmp-live/331/';
const CACHE_TTL_MS = 5 * 60 * 1000;

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'application/json, text/html, */*;q=0.8',
  Origin: 'https://www.investorgain.com',
  Referer: 'https://www.investorgain.com/',
};

const STATUS_LABELS = {
  U: 'Upcoming',
  O: 'Open',
  CT: 'Closing Today',
  C: 'Closed',
  L: 'Listed',
};

let cachedPayload = null;
let cachedAtMs = 0;

function decodeCfEmail(hex) {
  if (!hex || hex.length < 4) return '';
  const key = parseInt(hex.slice(0, 2), 16);
  if (Number.isNaN(key)) return '';
  let out = '';
  for (let i = 2; i < hex.length; i += 2) {
    out += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ key);
  }
  return out;
}

function replaceCfEmails(html) {
  return String(html || '').replace(
    /<a[^>]*data-cfemail="([0-9a-fA-F]+)"[^>]*>[\s\S]*?<\/a>/gi,
    (_m, hex) => decodeCfEmail(hex),
  );
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

function stripTags(html) {
  return decodeHtmlEntities(replaceCfEmails(html))
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function parseNumber(text) {
  if (!text) return null;
  const cleaned = String(text).replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
  if (!cleaned) return null;
  const val = Number(cleaned[0]);
  return Number.isFinite(val) ? val : null;
}

function parseRatingCell(html) {
  const flames = decodeHtmlEntities(html).match(/🔥/g);
  return flames ? flames.length : 1;
}

function parseDateCell(html) {
  const firstLine = stripTags(html).split('\n')[0]?.trim() || '';
  return firstLine || '-';
}

function buildInvestorGainApiUrl() {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const fy =
    month >= 4
      ? `${year}-${String(year + 1).slice(-2)}`
      : `${year - 1}-${String(year).slice(-2)}`;
  return `https://webnodejs.investorgain.com/cloud/v2/report/data-read/331/1/${month}/${year}/${fy}/0/all?search=`;
}

function extractGmpFromTimeline(row) {
  for (const field of [row.Listing, row.Close, row.Open]) {
    const match = stripTags(field).match(/GMP:\s*(-?\d+(?:\.\d+)?)/i);
    if (match) return Number(match[1]);
  }
  return null;
}

function parseInvestorGainJsonRow(row) {
  const rawNameHtml = replaceCfEmails(row.Name || '');
  const name = (row['~ipo_name'] || stripTags(rawNameHtml)).trim();
  if (!name) return null;

  const rawCategory = String(row['~IPO_Category'] || row['~ipo_category1'] || '').trim();
  const board =
    rawCategory === 'NSE SME' || rawCategory === 'BSE SME' ? rawCategory : 'Mainboard';

  const listedMatch = rawNameHtml.match(/L@\s*[\d,.]+(?:\s*\([^)]+\))?/i);
  const listedAt = listedMatch ? listedMatch[0].replace(/\s+/g, ' ').trim() : null;

  let status = String(row['~ipo_status1'] || '').trim();
  if (!STATUS_LABELS[status]) {
    status = listedAt ? 'L' : 'U';
  }

  const rawPrice = parseNumber(stripTags(row['Price (₹)']));
  const price = rawPrice && rawPrice > 0 ? rawPrice : null;

  const gmpPct = parseNumber(row['~gmp_percent_calc']) ?? 0;
  let gmp = extractGmpFromTimeline(row);
  if (gmp === null && price !== null && gmpPct !== 0) {
    gmp = Number(((price * gmpPct) / 100).toFixed(2));
  }

  const gmpHigh = parseNumber(row['~max_gmp1']) ?? (gmp && gmp > 0 ? gmp : 0);
  const gmpLow = gmp !== null ? Math.min(gmp, gmpHigh) : 0;

  const subText = stripTags(row.Sub);
  const sub = subText && subText !== '-' ? parseNumber(subText) : null;

  const sizeText = stripTags(row['IPO Size']);
  const sizeCr = sizeText && sizeText !== '-' ? parseNumber(sizeText) : null;

  const lot = parseNumber(stripTags(row.Lot));
  const folder = String(row['~urlrewrite_folder_name'] || '').trim();
  const id = row['~id']
    ? `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${row['~id']}`
    : name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  return {
    id,
    name,
    board,
    status,
    statusLabel: STATUS_LABELS[status] || 'Upcoming',
    listedAt,
    sourceUrl: folder ? `https://www.investorgain.com${folder}` : INVESTORGAIN_PAGE_URL,
    gmp,
    gmpPct,
    gmpLow,
    gmpHigh,
    rating: parseRatingCell(row['&#128293;Rating'] || row.Rating || ''),
    sub,
    price,
    sizeCr,
    lot,
    open: parseDateCell(row.Open),
    close: parseDateCell(row.Close),
    boa: parseDateCell(row['BoA Dt']),
    listing: parseDateCell(row.Listing),
    updated: stripTags(row['Updated-On']).replace(/\n/g, ' ').trim() || '-',
    anchor: String(row.Anchor || '').includes('✅'),
  };
}

async function fetchFromInvestorGainV2() {
  const res = await fetch(buildInvestorGainApiUrl(), {
    headers: BROWSER_HEADERS,
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    throw new Error(`InvestorGain v2 API returned HTTP ${res.status}`);
  }
  const json = await res.json();
  const rows = Array.isArray(json?.reportTableData) ? json.reportTableData : [];
  const items = rows.map(parseInvestorGainJsonRow).filter(Boolean);
  if (items.length === 0) {
    throw new Error('InvestorGain v2 API returned 0 IPO rows');
  }
  return items;
}

/**
 * Fetches live IPO GMP data from InvestorGain v2 API with a 5-minute in-memory cache
 * and stale-if-error fallback so temporary upstream outages do not break the page.
 */
export async function fetchLiveIpoGmp({ forceRefresh = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && cachedPayload && now - cachedAtMs < CACHE_TTL_MS) {
    return { ...cachedPayload, cached: true, stale: false };
  }

  try {
    const items = await fetchFromInvestorGainV2();
    cachedPayload = {
      items,
      fetchedAt: new Date().toISOString(),
      source: 'investorgain.com',
    };
    cachedAtMs = now;
    return { ...cachedPayload, cached: false, stale: false };
  } catch (err) {
    if (cachedPayload) {
      return { ...cachedPayload, cached: true, stale: true };
    }
    throw err;
  }
}
