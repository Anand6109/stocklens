const INVESTORGAIN_PAGE_URL = 'https://www.investorgain.com/report/ipo-gmp-live/331/';
const CACHE_TTL_MS = 5 * 60 * 1000;
const SUBSCRIPTION_CACHE_TTL_MS = 30 * 1000;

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
const historyCache = new Map();
const subscriptionCache = new Map();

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
  const upperNameHtml = rawNameHtml.toUpperCase();
  let board = 'Mainboard';
  if (upperNameHtml.includes('NSE SME')) {
    board = 'NSE SME';
  } else if (upperNameHtml.includes('BSE SME')) {
    board = 'BSE SME';
  } else if (rawCategory.toUpperCase().includes('SME') || upperNameHtml.includes('SME')) {
    board = 'SME';
  }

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

function mapIpoWatchStatus(label) {
  const lower = String(label || '').toLowerCase();
  if (lower.includes('closing')) return { status: 'CT', statusLabel: 'Closing Today' };
  if (lower.includes('open')) return { status: 'O', statusLabel: 'Open' };
  if (lower.includes('close')) return { status: 'C', statusLabel: 'Closed' };
  if (lower.includes('list')) return { status: 'L', statusLabel: 'Listed' };
  return { status: 'U', statusLabel: 'Upcoming' };
}

async function fetchFromIpoWatch() {
  const url = 'https://ipowatch.in/ipo-grey-market-premium-latest-ipo-gmp/';
  const res = await fetch(url, {
    headers: {
      'User-Agent': BROWSER_HEADERS['User-Agent'],
      Accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
    },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    throw new Error(`IPO Watch returned HTTP ${res.status}`);
  }
  const html = await res.text();
  const tables = html.match(/<table[\s\S]*?<\/table>/gi) || [];
  const items = [];

  // Table 0: Current / Upcoming / Open IPOs
  if (tables[0]) {
    const rows = tables[0].match(/<tr[\s\S]*?<\/tr>/gi) || [];
    for (const rowHtml of rows.slice(1)) {
      const cells = [...rowHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) =>
        stripTags(m[1]),
      );
      if (cells.length < 5) continue;
      const name = cells[0];
      if (!name || /no ipos found/i.test(name)) continue;

      const hrefMatch = rowHtml.match(/href="([^"]+)"/i);
      const priceNums = cells[1].match(/\d+(?:\.\d+)?/g);
      const price = priceNums ? Number(priceNums[priceNums.length - 1]) : null;
      const dateParts = cells[2].split(/\s*-\s*/);
      const open = dateParts[0]?.trim() || '-';
      const close = dateParts[1]?.trim() || '-';
      const rawType = cells[3] || '';
      const board = rawType.includes('NSE SME')
        ? 'NSE SME'
        : rawType.includes('BSE SME')
          ? 'BSE SME'
          : 'Mainboard';
      const { status, statusLabel } = mapIpoWatchStatus(cells[4]);
      const updated = cells[5] || '-';

      items.push({
        id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        name,
        board,
        status,
        statusLabel,
        listedAt: null,
        sourceUrl: hrefMatch ? `https://ipowatch.in${hrefMatch[1]}` : url,
        gmp: null,
        gmpPct: 0,
        gmpLow: 0,
        gmpHigh: 0,
        rating: 1,
        sub: null,
        price: price && Number.isFinite(price) ? price : null,
        sizeCr: null,
        lot: null,
        open,
        close,
        boa: '-',
        listing: '-',
        updated,
        anchor: false,
      });
    }
  }

  // Table 1: Recently Listed IPOs
  if (tables[1]) {
    const rows = tables[1].match(/<tr[\s\S]*?<\/tr>/gi) || [];
    for (const rowHtml of rows.slice(1)) {
      const cells = [...rowHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) =>
        stripTags(m[1]),
      );
      if (cells.length < 6) continue;
      const name = cells[0];
      if (!name || /no ipos found/i.test(name)) continue;

      const hrefMatch = rowHtml.match(/href="([^"]+)"/i);
      const price = parseNumber(cells[2]);
      const listPrice = parseNumber(cells[3]);
      const returns = cells[5] || '';
      const listedAt = listPrice !== null ? `L@${listPrice.toFixed(2)} (${returns})` : null;

      items.push({
        id: `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-listed`,
        name,
        board: 'Mainboard',
        status: 'L',
        statusLabel: 'Listed',
        listedAt,
        sourceUrl: hrefMatch ? `https://ipowatch.in${hrefMatch[1]}` : url,
        gmp: null,
        gmpPct: 0,
        gmpLow: 0,
        gmpHigh: 0,
        rating: 1,
        sub: null,
        price,
        sizeCr: null,
        lot: null,
        open: '-',
        close: '-',
        boa: '-',
        listing: cells[1] || '-',
        updated: cells[1] || '-',
        anchor: false,
      });
    }
  }

  if (items.length === 0) {
    throw new Error('IPO Watch returned 0 IPO rows');
  }
  return items;
}

/**
 * Fetches live IPO GMP data from InvestorGain v2 API, falling back to IPO Watch
 * and finally stale-if-error cache so temporary upstream outages do not break the page.
 */
export async function fetchLiveIpoGmp({ forceRefresh = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && cachedPayload && now - cachedAtMs < CACHE_TTL_MS) {
    return { ...cachedPayload, cached: true, stale: false };
  }

  const providers = [
    { source: 'investorgain.com', fetcher: fetchFromInvestorGainV2 },
    { source: 'ipowatch.in', fetcher: fetchFromIpoWatch },
  ];

  let lastError = null;
  for (const provider of providers) {
    try {
      const items = await provider.fetcher();
      cachedPayload = {
        items,
        fetchedAt: new Date().toISOString(),
        source: provider.source,
      };
      cachedAtMs = now;
      return { ...cachedPayload, cached: false, stale: false };
    } catch (err) {
      lastError = err;
      console.warn(`[IPO] ${provider.source} failed:`, err.message);
    }
  }

  if (cachedPayload) {
    return { ...cachedPayload, cached: true, stale: true };
  }
  throw lastError || new Error('All live IPO providers unavailable');
}

function extractNumericIpoId(id, sourceUrl) {
  const fromId = String(id || '').match(/-(\d+)$/);
  if (fromId) return fromId[1];
  const fromUrl = String(sourceUrl || '').match(/\/(\d+)\/?(?:\?.*)?$/);
  if (fromUrl) return fromUrl[1];
  return null;
}

function isAllowedSourceUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'www.investorgain.com' ||
        parsed.hostname === 'investorgain.com' ||
        parsed.hostname === 'ipowatch.in' ||
        parsed.hostname === 'www.ipowatch.in')
    );
  } catch {
    return false;
  }
}

function finalizeDailyGmpRows(rawRows, fallbackPrice) {
  const normalized = rawRows
    .filter((row) => row.date && row.gmp !== null)
    .map((row) => {
      const price = row.price && row.price > 0 ? row.price : fallbackPrice ?? null;
      const gmp = row.gmp;
      const estListing =
        row.estListing && row.estListing > 0 && (!price || row.estListing >= price || gmp < 0)
          ? row.estListing
          : price !== null
            ? Number((price + gmp).toFixed(2))
            : null;
      const estPct =
        row.estPct && row.estPct !== 0
          ? row.estPct
          : price && price > 0
            ? Number(((gmp / price) * 100).toFixed(2))
            : 0;
      return {
        date: row.date,
        price,
        gmp,
        estListing,
        estPct,
      };
    });

  return normalized.map((row, idx) => {
    const prev = normalized[idx + 1];
    const change = prev ? Number((row.gmp - prev.gmp).toFixed(2)) : null;
    return { ...row, change };
  });
}

function parseDailyGmpHtmlTable(html, fallbackPrice) {
  const tables = String(html || '').match(/<table[\s\S]*?<\/table>/gi) || [];
  for (const table of tables) {
    if (!/gmp\s*date/i.test(table)) continue;

    const headerCells = (table.match(/<th[^>]*>[\s\S]*?<\/th>/gi) || []).map((th) =>
      stripTags(th).toLowerCase(),
    );
    const dateIdx = headerCells.findIndex((h) => h.includes('date'));
    const priceIdx = headerCells.findIndex((h) => h.includes('ipo price') || h === 'price');
    const gmpIdx = headerCells.findIndex((h) => h === 'gmp' || h.startsWith('gmp '));
    const estIdx = headerCells.findIndex((h) => h.includes('estimated listing') || h.includes('est'));

    const rows = [...table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];
    const parsed = [];

    for (const [, rowHtml] of rows) {
      const cells = [...rowHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) =>
        stripTags(m[1]),
      );
      if (cells.length < 3) continue;

      const dateRaw = cells[dateIdx >= 0 ? dateIdx : 0] || '';
      const date = dateRaw.replace(/\s+/g, ' ').trim();
      if (!date || /date/i.test(date)) continue;

      const price =
        priceIdx >= 0 ? parseNumber(cells[priceIdx]) : parseNumber(cells[1]);
      const gmpCell = cells[gmpIdx >= 0 ? gmpIdx : 2] || '';
      const gmp = parseNumber(gmpCell);
      if (gmp === null) continue;

      let estListing = null;
      let estPct = null;
      if (estIdx >= 0 && cells[estIdx]) {
        const estText = cells[estIdx];
        estListing = parseNumber(estText.split('(')[0]);
        const pctMatch = estText.match(/\((-?\d+(?:\.\d+)?)\s*%\)/);
        if (pctMatch) estPct = Number(pctMatch[1]);
      }

      parsed.push({ date, price, gmp, estListing, estPct });
    }

    if (parsed.length > 0) {
      return finalizeDailyGmpRows(parsed, fallbackPrice);
    }
  }
  return [];
}

function parseDailyGmpJsonRows(rows, fallbackPrice) {
  if (!Array.isArray(rows) || rows.length === 0) return [];
  const parsed = rows
    .map((row) => {
      const date = stripTags(row.gmp_date || row.date || row.gmpDate || '').trim();
      const gmp = parseNumber(row.gmp ?? row.gmp_value);
      const price = parseNumber(row.max_ipo_price ?? row.ipo_price ?? row.price);
      const estListing = parseNumber(row.estimated_listing_price ?? row.est_listing);
      const estPct = parseNumber(row.gmp_percent_raw ?? row.gmp_percent ?? row.est_pct);
      return { date, price, gmp, estListing, estPct };
    })
    .filter((r) => r.date && r.gmp !== null);

  return finalizeDailyGmpRows(parsed, fallbackPrice);
}

/**
 * Fetches day-wise GMP history for a single IPO from InvestorGain,
 * falling back to parsing the IPO's detail page HTML when needed.
 */
export async function fetchIpoGmpHistory({
  id,
  sourceUrl,
  fallbackPrice = null,
  forceRefresh = false,
} = {}) {
  const numericId = extractNumericIpoId(id, sourceUrl);
  const cacheKey = numericId || id || sourceUrl;
  const now = Date.now();

  const cached = historyCache.get(cacheKey);
  if (!forceRefresh && cached && now - cached.atMs < CACHE_TTL_MS) {
    return { ...cached.payload, cached: true };
  }

  let items = [];
  let source = 'investorgain.com';

  if (numericId) {
    try {
      const apiUrl = `https://webnodejs.investorgain.com/cloud/v2/ipo/ipo-gmp-read/${numericId}/true`;
      const res = await fetch(apiUrl, {
        headers: BROWSER_HEADERS,
        signal: AbortSignal.timeout(9000),
      });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json?.ipoGmpData)) {
          items = parseDailyGmpJsonRows(json.ipoGmpData, fallbackPrice);
        }
        if (items.length === 0 && json?.ipoGmpTable) {
          items = parseDailyGmpHtmlTable(json.ipoGmpTable, fallbackPrice);
        }
      }
    } catch (err) {
      console.warn(`[IPO History] InvestorGain JSON failed for ${numericId}:`, err.message);
    }
  }

  if (items.length === 0 && isAllowedSourceUrl(sourceUrl)) {
    try {
      const res = await fetch(sourceUrl, {
        headers: {
          'User-Agent': BROWSER_HEADERS['User-Agent'],
          Accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
        },
        signal: AbortSignal.timeout(9000),
      });
      if (res.ok) {
        const html = await res.text();
        items = parseDailyGmpHtmlTable(html, fallbackPrice);
        source = new URL(sourceUrl).hostname;
      }
    } catch (err) {
      console.warn(`[IPO History] HTML fallback failed for ${sourceUrl}:`, err.message);
    }
  }

  const payload = {
    id: id || numericId || '',
    items,
    fetchedAt: new Date().toISOString(),
    source,
  };

  if (items.length > 0 && cacheKey) {
    historyCache.set(cacheKey, { payload, atMs: now });
  }

  return { ...payload, cached: false };
}

/**
 * Fetches live category-wise IPO subscription breakdown (QIB, NII, S-NII, B-NII, RII, Overall)
 * from InvestorGain v2 subscription API.
 */
export async function fetchIpoSubscription({
  id,
  sourceUrl,
  lot = null,
  forceRefresh = false,
} = {}) {
  const numericId = extractNumericIpoId(id, sourceUrl);
  const cacheKey = `${numericId || id || sourceUrl}:${lot || ''}`;
  const now = Date.now();

  const cached = subscriptionCache.get(cacheKey);
  if (!forceRefresh && cached && now - cached.atMs < SUBSCRIPTION_CACHE_TTL_MS) {
    return { ...cached.payload, cached: true };
  }

  let rows = [];
  let overall = null;
  let bidDate = null;

  if (numericId) {
    try {
      const apiUrl = `https://webnodejs.investorgain.com/cloud/v2/ipo/ipo-subscription-read/${numericId}`;
      const res = await fetch(apiUrl, {
        headers: BROWSER_HEADERS,
        signal: AbortSignal.timeout(9000),
      });
      if (res.ok) {
        const json = await res.json();
        const biddingList = Array.isArray(json?.data?.ipoBiddingData)
          ? json.data.ipoBiddingData
          : [];
        const latest =
          biddingList.length > 0
            ? biddingList.reduce((acc, item) => {
                const itemScore = Number(item?.Seq ?? 0) * 1e9 + Number(item?.id ?? 0);
                const accScore = Number(acc?.Seq ?? 0) * 1e9 + Number(acc?.id ?? 0);
                return itemScore >= accScore ? item : acc;
              })
            : null;

        if (latest) {
          bidDate = stripTags(latest.bid_date || '').trim() || null;
          const totalOffered = parseNumber(latest.total_offered) ?? 0;
          const totalSub = parseNumber(latest.total) ?? 0;
          const validLot = lot && lot > 0 ? lot : null;

          const makeEntry = (key, label, subVal, offeredVal, isSubRow = false) => {
            const shares = parseNumber(offeredVal) ?? 0;
            const subscription = parseNumber(subVal) ?? 0;
            const lots = validLot && shares > 0 ? Math.round(shares / validLot) : null;
            const pctOfTotal =
              totalOffered > 0 ? Number(((shares / totalOffered) * 100).toFixed(1)) : 0;
            return {
              key,
              label,
              subscription,
              shares,
              lots,
              pctOfTotal,
              isSubRow,
            };
          };

          const candidateRows = [
            makeEntry('qib', 'QIB', latest.qib, latest.qib_offered),
            makeEntry('nii', 'NII', latest.nii, latest.nii_offered),
            makeEntry('snii', 'S-NII (≤ 10L)', latest.nii_small, latest.nii_offered_small, true),
            makeEntry('bnii', 'B-NII (> ₹10L)', latest.nii_big, latest.nii_offered_big, true),
            makeEntry('rii', 'RII', latest.rii, latest.rii_offered),
            makeEntry('emp', 'Employee', latest.emp, latest.emp_offered),
            makeEntry('sh', 'Shareholder', latest.shareholder, latest.shareholder_offered),
            makeEntry('other', 'Others', latest.other, latest.other_offered),
          ];

          rows = candidateRows.filter((entry) => {
            if (entry.key === 'emp' || entry.key === 'sh' || entry.key === 'other') {
              return entry.shares > 0 || entry.subscription > 0;
            }
            return true;
          });

          if (totalOffered > 0 || totalSub > 0) {
            overall = {
              key: 'overall',
              label: 'Overall',
              subscription: totalSub,
              shares: totalOffered,
              lots: validLot && totalOffered > 0 ? Math.round(totalOffered / validLot) : null,
              pctOfTotal: 100,
              isSubRow: false,
            };
          }
        }
      }
    } catch (err) {
      console.warn(`[IPO Subscription] InvestorGain failed for ${numericId}:`, err.message);
    }
  }

  const payload = {
    id: id || numericId || '',
    bidDate,
    rows,
    overall,
    fetchedAt: new Date().toISOString(),
    source: 'investorgain.com',
  };

  if (rows.length > 0 && cacheKey) {
    subscriptionCache.set(cacheKey, { payload, atMs: now });
  }

  return { ...payload, cached: false };
}
