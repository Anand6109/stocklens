import { xmlText } from '../utils/xml.js';

const SOURCES = [
  'moneycontrol.com', 'economictimes.indiatimes.com', 'livemint.com',
  'timesofindia.indiatimes.com', 'indiatoday.in', 'ndtv.com',
  'business-standard.com', 'cnbctv18.com', 'financialexpress.com',
  'hindustantimes.com', 'thehindu.com',
];

function tag(block, name) {
  const match = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, 'i'));
  return match ? xmlText(match[1]) : '';
}

function classify(title) {
  const text = title.toLowerCase();
  if (/quarterly results?|financial results?|earnings|q[1-4]\s*(?:fy)?\s*\d{2,4}|results declared|profit (?:rises|falls|jumps|drops)/i.test(text)) return 'result';
  if (/dividend|record date|ex.date/i.test(text)) return 'dividend';
  if (/agm|annual general meeting|board meeting|shareholder meeting/i.test(text)) return 'meeting';
  if (/acquisition|merger|demerger|launch|order win|regulatory approval|appointed|resignation|buyback|split/i.test(text)) return 'announcement';
  return null;
}

async function searchNews(query) {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-IN&gl=IN&ceid=IN:en`;
  const response = await fetch(url, {
    headers: { 'User-Agent': 'StockLens/1.0 (public news search)' },
    signal: AbortSignal.timeout(9000),
  });
  if (!response.ok) throw new Error(`News search returned ${response.status}`);
  const xml = await response.text();
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)]
    .map(([, item]) => {
      const title = tag(item, 'title');
      const sourceMatch = item.match(/<source[^>]*>([\s\S]*?)<\/source>/i);
      return {
        title,
        url: tag(item, 'link'),
        publishedAt: tag(item, 'pubDate'),
        source: sourceMatch ? xmlText(sourceMatch[1]) : 'Google News',
      };
    })
    .filter((item) => item.title && item.url);
}

export async function researchCompany(name, ticker) {
  const cleanName = name.replace(/\b(ltd|limited|inc|corporation|corp)\b/gi, '').trim();
  const terms = [...new Set([cleanName, ticker].filter(Boolean))];
  const queries = [
    terms.map((term) => `"${term}"`).join(' OR '),
    ...SOURCES.map((source) => `(${terms.map((term) => `"${term}"`).join(' OR ')}) site:${source}`),
  ];

  const responses = await Promise.allSettled(queries.map(searchNews));
  const articles = responses.flatMap((result) => (result.status === 'fulfilled' ? result.value : []));
  const needleTerms = terms.map((term) => term.toLowerCase()).filter((term) => term.length > 2);
  const relevant = articles.filter((article) =>
    needleTerms.some((term) => article.title.toLowerCase().includes(term)),
  );
  const unique = [...new Map(relevant.map((article) => [article.url, article])).values()]
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .slice(0, 50);

  const news = [];
  const events = [];
  for (const [index, article] of unique.entries()) {
    const date = new Date(article.publishedAt);
    if (!Number.isFinite(date.getTime())) continue;
    const eventCategory = classify(article.title);
    const hours = Math.max(0, Math.floor((Date.now() - date.getTime()) / 3600000));
    const timeAgo = hours < 1 ? 'just now' : hours < 24 ? `${hours} hours ago` : `${Math.floor(hours / 24)} days ago`;

    news.push({
      id: `web-${index}`,
      source: article.source,
      timeAgo,
      publishedAt: date.toISOString(),
      title: article.title,
      paragraphs: [article.title],
      linkUrl: article.url,
    });

    if (eventCategory) {
      events.push({
        id: `event-${index}`,
        day: String(date.getDate()).padStart(2, '0'),
        month: date.toLocaleString('en', { month: 'short', timeZone: 'UTC' }),
        year: date.getUTCFullYear(),
        dateTimestamp: date.getTime(),
        title:
          eventCategory === 'result'
            ? 'Results / Earnings coverage'
            : eventCategory === 'dividend'
              ? 'Dividend coverage'
              : eventCategory === 'meeting'
                ? 'Meeting coverage'
                : 'Corporate announcement',
        badge: 'Reported',
        badgeType: 'completed',
        subtitle: article.title,
        category: eventCategory,
        sourceName: article.source,
        sourceUrl: article.url,
      });
    }
  }

  return { news, events, searchedSources: SOURCES.length + 1, indexedArticles: unique.length };
}
