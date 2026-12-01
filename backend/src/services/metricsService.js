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
