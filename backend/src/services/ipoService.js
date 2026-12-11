const INVESTORGAIN_GMP_URL = 'https://www.investorgain.com/report/live-ipo-gmp/331/';
const CACHE_TTL_MS = 5 * 60 * 1000;

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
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
    const code = parseInt(hex.slice(i, i + 2), 16) ^ key;
    out += String.fromCharCode(code);
  }
  return out;
}

function replaceCfEmails(html) {
  return html.replace(
    /<a[^>]*data-cfemail="([0-9a-fA-F]+)"[^>]*>[\s\S]*?<\/a>/gi,
    (_m, hex) => decodeCfEmail(hex),
  );
}

function decodeHtmlEntities(str) {
  return str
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
  const cleaned = text.replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
  if (!cleaned) return null;
  const val = Number(cleaned[0]);
  return Number.isFinite(val) ? val : null;
}

function extractCellsByLabel(rowHtml) {
  const cells = {};
  const tdRegex = /<td\b([^>]*)>([\s\S]*?)<\/td>/gi;
  let match;
  let index = 0;
  while ((match = tdRegex.exec(rowHtml)) !== null) {
    const attrs = match[1];
    const body = match[2];
    const labelMatch = attrs.match(/data-label="([^"]*)"/i);
    const rawLabel = labelMatch ? decodeHtmlEntities(labelMatch[1]).trim() : `col_${index}`;
    cells[rawLabel] = body;
    index += 1;
  }
  return cells;
}

function parseNameCell(html) {
  const decoded = replaceCfEmails(html);
  const linkMatch = decoded.match(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/i);
  const href = linkMatch ? linkMatch[1].trim() : '';
  const name = linkMatch ? stripTags(linkMatch[2]) : stripTags(decoded);

  const badgeMatches = [...decoded.matchAll(/<span[^>]*class="[^"]*badge[^"]*"[^>]*>([\s\S]*?)<\/span>/gi)]
    .map((m) => stripTags(m[1]));

  let board = 'Mainboard';
  let status = null;
  for (const badge of badgeMatches) {
    if (badge === 'NSE SME' || badge === 'BSE SME') {
      board = badge;
    } else if (badge === 'U' || badge === 'O' || badge === 'CT' || badge === 'C' || badge === 'L') {
      status = badge;
    }
  }

  const listedMatch = decoded.match(/L@\s*[\d,.]+(?:\s*\([^)]+\))?/i);
  const listedAt = listedMatch ? listedMatch[0].replace(/\s+/g, ' ').trim() : null;

  if (!status) {
    status = listedAt ? 'L' : 'U';
  }

  const slugMatch = href.match(/\/gmp\/([^/]+)\/(\d+)/i);
  const id = slugMatch
    ? `${slugMatch[1]}-${slugMatch[2]}`
    : name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  return {
    id,
    name,
    board,
    status,
    statusLabel: STATUS_LABELS[status] || 'Upcoming',
    listedAt,
    sourceUrl: href ? `https://www.investorgain.com${href}` : INVESTORGAIN_GMP_URL,
  };
}

function parseGmpCell(html) {
  const text = stripTags(html);
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const mainLine = lines[0] || '';
  const rangeLine = lines[1] || '';

  let gmp = null;
  let gmpPct = 0;

  if (!mainLine.includes('--')) {
    const gmpMatch = mainLine.match(/₹\s*(-?\d+(?:\.\d+)?)/);
    if (gmpMatch) {
      gmp = Number(gmpMatch[1]);
    }
    const pctMatch = mainLine.match(/\((-?\d+(?:\.\d+)?)%\)/);
    if (pctMatch) {
      gmpPct = Number(pctMatch[1]);
    }
  }

  let gmpLow = 0;
  let gmpHigh = 0;
  const rangeMatch = rangeLine.match(/(-?\d+(?:\.\d+)?)\s*↓\s*\/\s*(-?\d+(?:\.\d+)?)\s*↑/);
  if (rangeMatch) {
    gmpLow = Number(rangeMatch[1]);
    gmpHigh = Number(rangeMatch[2]);
  }

  return { gmp, gmpPct, gmpLow, gmpHigh };
}

function parseRatingCell(html) {
  const decoded = decodeHtmlEntities(html);
  const flames = decoded.match(/🔥/g);
  return flames ? flames.length : 1;
}

function parseDateCell(html) {
  const text = stripTags(html);
  const firstLine = text.split('\n')[0]?.trim() || '';
  return firstLine || '-';
}

function parseIpoRows(html) {
  const tbodyMatch = html.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/i);
  if (!tbodyMatch) {
    throw new Error('Could not locate live IPO table on InvestorGain');
  }

  const rowMatches = tbodyMatch[1].match(/<tr\b[\s\S]*?<\/tr>/gi) || [];
  const items = [];

  for (const rowHtml of rowMatches) {
    const cells = extractCellsByLabel(rowHtml);
    if (!cells.Name) continue;

    const nameInfo = parseNameCell(cells.Name);
    if (!nameInfo.name) continue;

    const gmpInfo = parseGmpCell(cells.GMP || '');
    const ratingCellKey = Object.keys(cells).find((k) => k.includes('Rating')) || '';
    const rating = parseRatingCell(cells[ratingCellKey] || '');

    const subText = stripTags(cells.Sub || '');
    const sub = subText && subText !== '-' ? parseNumber(subText) : null;

    const price = parseNumber(stripTags(cells['Price (₹)'] || ''));
    const sizeCr = parseNumber(stripTags(cells['IPO Size'] || ''));
    const lot = parseNumber(stripTags(cells.Lot || ''));

    const open = parseDateCell(cells.Open || '');
    const close = parseDateCell(cells.Close || '');
    const boa = parseDateCell(cells['BoA Dt'] || '');
    const listing = parseDateCell(cells.Listing || '');
    const updated = stripTags(cells['Updated-On'] || '').replace(/\n/g, ' ').trim() || '-';
    const anchor = (cells.Anchor || '').includes('✅');

    items.push({
      ...nameInfo,
      ...gmpInfo,
      rating,
      sub,
      price,
      sizeCr,
      lot,
      open,
      close,
      boa,
      listing,
      updated,
      anchor,
    });
  }

  return items;
}

/**
 * Fetches live IPO GMP data from InvestorGain with a 5-minute in-memory cache.
 */
export async function fetchLiveIpoGmp({ forceRefresh = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && cachedPayload && now - cachedAtMs < CACHE_TTL_MS) {
    return { ...cachedPayload, cached: true };
  }

  const response = await fetch(INVESTORGAIN_GMP_URL, {
    headers: BROWSER_HEADERS,
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new Error(`InvestorGain returned HTTP ${response.status}`);
  }

  const html = await response.text();
  const items = parseIpoRows(html);

  if (items.length === 0) {
    throw new Error('InvestorGain returned 0 IPO rows');
  }

  cachedPayload = {
    items,
    fetchedAt: new Date().toISOString(),
    source: 'investorgain.com',
  };
  cachedAtMs = now;

  return { ...cachedPayload, cached: false };
}
