import { xmlText } from '../utils/xml.js';

const BROWSER_HEADERS = { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' };

async function fetchScreenerHtml(cleanTicker, cleanName) {
  if (cleanTicker) {
    try {
      const directRes = await fetch(`https://www.screener.in/company/${cleanTicker}/consolidated/`, {
        headers: BROWSER_HEADERS,
        redirect: 'follow',
        signal: AbortSignal.timeout(6000),
      });
      if (directRes.ok) return await directRes.text();

      const fallbackRes = await fetch(`https://www.screener.in/company/${cleanTicker}/`, {
        headers: BROWSER_HEADERS,
        redirect: 'follow',
        signal: AbortSignal.timeout(6000),
      });
      if (fallbackRes.ok) return await fallbackRes.text();
    } catch {
      // Fall through to Screener search API
    }
  }

  const searchTerms = [cleanTicker, cleanName].filter(Boolean);
  for (const term of searchTerms) {
    try {
      const searchRes = await fetch(
        `https://www.screener.in/api/company/search/?q=${encodeURIComponent(term)}`,
        { headers: BROWSER_HEADERS, signal: AbortSignal.timeout(5000) },
      );
      if (searchRes.ok) {
        const matches = await searchRes.json();
        if (Array.isArray(matches) && matches.length > 0 && matches[0].url) {
          const compRes = await fetch(`https://www.screener.in${matches[0].url}`, {
            headers: BROWSER_HEADERS,
            redirect: 'follow',
            signal: AbortSignal.timeout(6000),
          });
          if (compRes.ok) return await compRes.text();
        }
      }
    } catch {
      // Continue to next search term
    }
  }
  return null;
}

async function fetchYahooJson(url, timeoutMs) {
  try {
    const res = await fetch(url, {
      headers: BROWSER_HEADERS,
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.ok) return await res.json();
  } catch {
    return null;
  }
  return null;
}

/**
 * Direct fetch for live market price, industry, and the 9 Screener financial ratios.
 */
export async function fetchLiveFinancialMetrics(name, ticker) {
  const cleanTicker = (ticker || '').trim().toUpperCase().replace('.NS', '').replace('.BO', '');
  const cleanName = (name || '').replace(/\b(ltd|limited|inc|corporation|corp)\b/gi, '').trim();

  const [screenerHtml, yahooData, yahooSearchData] = await Promise.all([
    fetchScreenerHtml(cleanTicker, cleanName),
    cleanTicker
      ? fetchYahooJson(`https://query1.finance.yahoo.com/v8/finance/chart/${cleanTicker}.NS?interval=1d`, 6000)
      : Promise.resolve(null),
    cleanTicker
      ? fetchYahooJson(`https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(cleanTicker + '.NS')}&quotesCount=1`, 5000)
      : Promise.resolve(null),
  ]);

  let livePrice = 'NA';
  let priceChange = 'NA';
  let priceChangePercent = 'NA';
  let isPositive = true;
  let priceDate = 'NA';

  const meta = yahooData?.chart?.result?.[0]?.meta;
  if (meta && typeof meta.regularMarketPrice === 'number') {
    const price = meta.regularMarketPrice;
    const prevClose = meta.chartPreviousClose || price;
    const diff = price - prevClose;
    const pct = prevClose ? (diff / prevClose) * 100 : 0;
    livePrice = `₹ ${price.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
    priceChange = (diff >= 0 ? '+' : '') + diff.toFixed(2);
    priceChangePercent = (pct >= 0 ? '+' : '') + pct.toFixed(2) + '%';
    isPositive = diff >= 0;
    priceDate = 'Live - ' + new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  }

  const metrics = {
    marketCap: 'NA',
    currentPrice: livePrice,
    highLow: 'NA',
    stockPE: 'NA',
    bookValue: 'NA',
    dividendYield: 'NA',
    roce: 'NA',
    roe: 'NA',
    faceValue: 'NA',
  };

  let bseCode = 'NA';
  let bseUrl = '';
  let resolvedName = name;
  let resolvedIndustry = 'NA';

  if (screenerHtml) {
    const bseUrlMatch = screenerHtml.match(
      /https?:\/\/(?:www\.)?bseindia\.com\/stock-share-price\/[^"'\s<>]+\/(\d{6})\/?/i,
    );
    if (bseUrlMatch) {
      bseUrl = bseUrlMatch[0];
      bseCode = bseUrlMatch[1];
    } else {
      const bseMatch = screenerHtml.match(/bseindia\.com[^"]*(\d{6})/i);
      if (bseMatch) bseCode = bseMatch[1];
    }

    const h1Match = screenerHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    if (h1Match) resolvedName = h1Match[1].replace(/<[^>]+>/g, '').trim();

    const industryMatch =
      screenerHtml.match(/<a[^>]*title="Industry"[^>]*>([\s\S]*?)<\/a>/i) ||
      screenerHtml.match(/<a[^>]*title="Broad Industry"[^>]*>([\s\S]*?)<\/a>/i);
    if (industryMatch) {
      const cleaned = xmlText(industryMatch[1].replace(/<[^>]+>/g, ''));
      if (cleaned) resolvedIndustry = cleaned;
    }

    const topRatiosMatch = screenerHtml.match(/<ul id="top-ratios"[^>]*>([\s\S]*?)<\/ul>/i);
    if (topRatiosMatch) {
      const items = [...topRatiosMatch[1].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)];
      for (const [, item] of items) {
        const nameMatch = item.match(/<span class="name">([\s\S]*?)<\/span>/i);
        if (!nameMatch) continue;
        const ratioName = nameMatch[1].replace(/<[^>]+>/g, '').trim();
        const numbers = [...item.matchAll(/class="number">([^<]+)<\/span>/gi)].map((m) => m[1].trim());

        if (ratioName === 'High / Low') {
          if (numbers.length >= 2) metrics.highLow = `₹ ${numbers[0]} / ${numbers[1]}`;
          else if (numbers[0]) metrics.highLow = `₹ ${numbers[0]}`;
        } else if (ratioName === 'Market Cap' && numbers[0]) {
          metrics.marketCap = `₹ ${numbers[0]} Cr.`;
        } else if (ratioName === 'Current Price' && numbers[0]) {
          if (livePrice === 'NA') {
            livePrice = `₹ ${numbers[0]}`;
            metrics.currentPrice = livePrice;
            priceDate = '2 Nov - close price';
          }
        } else if (ratioName === 'Book Value' && numbers[0]) {
          metrics.bookValue = `₹ ${numbers[0]}`;
        } else if (ratioName === 'Face Value' && numbers[0]) {
          metrics.faceValue = `₹ ${numbers[0]}`;
        } else if (ratioName === 'Dividend Yield' && numbers[0]) {
          metrics.dividendYield = `${numbers[0]} %`;
        } else if (ratioName === 'ROCE' && numbers[0]) {
          metrics.roce = `${numbers[0]} %`;
        } else if (ratioName === 'ROE' && numbers[0]) {
          metrics.roe = `${numbers[0]} %`;
        } else if (ratioName === 'Stock P/E' && numbers[0]) {
          metrics.stockPE = numbers[0];
        }
      }
    }
  }

  if (resolvedIndustry === 'NA' && yahooSearchData?.quotes?.[0]) {
    const quote = yahooSearchData.quotes[0];
    resolvedIndustry = quote.industry || quote.sector || 'NA';
  }

  metrics.currentPrice = livePrice;

  return {
    name: resolvedName,
    ticker: cleanTicker,
    bseCode,
    bseUrl,
    nseCode: cleanTicker,
    industry: resolvedIndustry,
    currentPrice: livePrice,
    priceChange,
    priceChangePercent,
    isPositive,
    priceDate,
    metrics,
  };
}

const CHART_RANGE_MAP = {
  '1D': { range: '1d', interval: '5m' },
  '1W': { range: '5d', interval: '30m' },
  '1M': { range: '1mo', interval: '1d' },
  '6M': { range: '6mo', interval: '1d' },
  '1Y': { range: '1y', interval: '1d' },
  '5Y': { range: '5y', interval: '1wk' },
};

function formatPointLabel(unixSec, timeframe) {
  const date = new Date(unixSec * 1000);
  if (timeframe === '1D') {
    return date.toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }
  if (timeframe === '5Y') {
    return date.toLocaleDateString('en-GB', {
      timeZone: 'Asia/Kolkata',
      month: 'short',
      year: 'numeric',
    });
  }
  return date.toLocaleDateString('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
  });
}

/**
 * Fetches historical price, volume, OHLC, and 50-period DMA from Yahoo Finance.
 */
export async function fetchStockChart(ticker, timeframe = '1Y') {
  const cleanTicker = (ticker || '').trim().toUpperCase().replace('.NS', '').replace('.BO', '');
  if (!cleanTicker) {
    throw new Error('Ticker is required');
  }

  const tf = CHART_RANGE_MAP[timeframe] ? timeframe : '1Y';
  const { range, interval } = CHART_RANGE_MAP[tf];

  let result = null;
  for (const suffix of ['.NS', '.BO']) {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(cleanTicker + suffix)}?range=${range}&interval=${interval}`;
    const json = await fetchYahooJson(url, 6000);
    const candidate = json?.chart?.result?.[0];
    if (candidate?.timestamp?.length) {
      result = candidate;
      break;
    }
  }

  if (!result) {
    throw new Error('Chart data unavailable for this stock');
  }

  const timestamps = result.timestamp || [];
  const quote = result.indicators?.quote?.[0] || {};
  const closes = quote.close || [];
  const opens = quote.open || [];
  const highs = quote.high || [];
  const lows = quote.low || [];
  const volumes = quote.volume || [];

  const rawPoints = [];
  for (let i = 0; i < timestamps.length; i++) {
    const close = closes[i];
    if (typeof close !== 'number' || !Number.isFinite(close)) continue;
    rawPoints.push({
      label: formatPointLabel(timestamps[i], tf),
      close: Number(close.toFixed(2)),
      open: typeof opens[i] === 'number' ? opens[i] : close,
      high: typeof highs[i] === 'number' ? highs[i] : close,
      low: typeof lows[i] === 'number' ? lows[i] : close,
      volume: typeof volumes[i] === 'number' && Number.isFinite(volumes[i]) ? volumes[i] : 0,
    });
  }

  if (rawPoints.length === 0) {
    throw new Error('No valid price points returned');
  }

  // Rolling 50-period simple moving average (uses available window for shorter segments)
  const windowSize = 50;
  let runningSum = 0;
  const points = rawPoints.map((pt, idx) => {
    runningSum += pt.close;
    if (idx >= windowSize) {
      runningSum -= rawPoints[idx - windowSize].close;
    }
    const count = Math.min(idx + 1, windowSize);
    return {
      label: pt.label,
      close: pt.close,
      volume: pt.volume,
      dma: Number((runningSum / count).toFixed(2)),
    };
  });

  const firstClose = rawPoints[0].close;
  const lastClose = rawPoints[rawPoints.length - 1].close;
  const prevClose =
    typeof result.meta?.chartPreviousClose === 'number'
      ? result.meta.chartPreviousClose
      : firstClose;
  const baseForReturn = tf === '1D' ? prevClose : firstClose;
  const returnPct = baseForReturn ? Number((((lastClose - baseForReturn) / baseForReturn) * 100).toFixed(2)) : 0;

  const lastPoint = rawPoints[rawPoints.length - 1];
  const ohlc = {
    open: Number(lastPoint.open.toFixed(2)),
    high: Number(Math.max(...rawPoints.slice(-1).map((p) => p.high)).toFixed(2)),
    low: Number(Math.min(...rawPoints.slice(-1).map((p) => p.low)).toFixed(2)),
    prevClose: Number(prevClose.toFixed(2)),
  };

  return {
    ticker: cleanTicker,
    timeframe: tf,
    returnPct,
    ohlc,
    points,
  };
}
