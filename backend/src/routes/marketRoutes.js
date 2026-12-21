import { Router } from 'express';
import { researchCompany } from '../services/researchService.js';
import { fetchLiveFinancialMetrics, fetchStockChart } from '../services/metricsService.js';
import {
  fetchIpoGmpHistory,
  fetchIpoSubscription,
  fetchLiveIpoGmp,
} from '../services/ipoService.js';

const router = Router();

/**
 * GET /api/research?name=TCS&ticker=TCS
 * Fetches live company news and corporate events from Google News RSS.
 */
router.get('/api/research', async (req, res) => {
  const name = String(req.query.name || '').trim();
  const ticker = String(req.query.ticker || '').trim();

  if (!name) {
    return res.status(400).json({ error: 'Company name is required' });
  }

  try {
    const data = await researchCompany(name, ticker);
    return res.json(data);
  } catch (error) {
    return res.status(502).json({
      error: 'Public news search is temporarily unavailable',
      detail: error.message,
    });
  }
});

/**
 * GET /api/metrics?name=TCS&ticker=TCS
 * Fetches live stock price, industry, BSE code, and the 9 Screener financial ratios.
 */
router.get('/api/metrics', async (req, res) => {
  const name = String(req.query.name || '').trim();
  const ticker = String(req.query.ticker || '').trim();

  if (!name && !ticker) {
    return res.status(400).json({ error: 'Name or ticker required' });
  }

  try {
    const data = await fetchLiveFinancialMetrics(name, ticker);
    return res.json(data);
  } catch (error) {
    console.error('Error fetching financial metrics:', error);
    return res.status(502).json({ error: 'Live metrics unavailable' });
  }
});

/**
 * GET /api/chart?ticker=TCS&range=1Y
 * Fetches historical price, volume, OHLC, and 50 DMA for a stock.
 */
router.get('/api/chart', async (req, res) => {
  const ticker = String(req.query.ticker || '').trim();
  const range = String(req.query.range || '1Y').trim().toUpperCase();

  if (!ticker) {
    return res.status(400).json({ error: 'Ticker is required' });
  }

  try {
    const data = await fetchStockChart(ticker, range);
    return res.json(data);
  } catch (error) {
    console.error('Error fetching stock chart:', error);
    return res.status(502).json({ error: 'Chart data unavailable' });
  }
});

/**
 * GET /api/ipos
 * Fetches live IPO GMP data from InvestorGain (cached for 5 minutes unless ?refresh=true).
 */
router.get('/api/ipos', async (req, res) => {
  const forceRefresh = req.query.refresh === 'true';

  try {
    const data = await fetchLiveIpoGmp({ forceRefresh });
    return res.json(data);
  } catch (error) {
    console.error('Error fetching live IPO GMP:', error);
    return res.status(502).json({
      error: 'Live IPO GMP data is temporarily unavailable',
      detail: error.message,
    });
  }
});

/**
 * GET /api/ipos/history?id=...&sourceUrl=...&price=...
 * Fetches real-time day-wise GMP history for a single IPO.
 */
router.get('/api/ipos/history', async (req, res) => {
  const id = String(req.query.id || '').trim();
  const sourceUrl = String(req.query.sourceUrl || '').trim();
  const rawPrice = Number(req.query.price);
  const fallbackPrice = Number.isFinite(rawPrice) && rawPrice > 0 ? rawPrice : null;
  const forceRefresh = req.query.refresh === 'true';

  if (!id && !sourceUrl) {
    return res.status(400).json({ error: 'IPO id is required' });
  }

  try {
    const data = await fetchIpoGmpHistory({
      id,
      sourceUrl,
      fallbackPrice,
      forceRefresh,
    });
    return res.json(data);
  } catch (error) {
    console.error('Error fetching IPO GMP history:', error);
    return res.status(502).json({
      error: 'Daily GMP history is temporarily unavailable',
      detail: error.message,
    });
  }
});

/**
 * GET /api/ipos/subscription?id=...&sourceUrl=...&lot=...
 * Fetches live category-wise subscription breakdown for a single IPO.
 */
router.get('/api/ipos/subscription', async (req, res) => {
  const id = String(req.query.id || '').trim();
  const sourceUrl = String(req.query.sourceUrl || '').trim();
  const rawLot = Number(req.query.lot);
  const lot = Number.isFinite(rawLot) && rawLot > 0 ? rawLot : null;
  const forceRefresh = req.query.refresh === 'true';

  if (!id && !sourceUrl) {
    return res.status(400).json({ error: 'IPO id is required' });
  }

  try {
    const data = await fetchIpoSubscription({
      id,
      sourceUrl,
      lot,
      forceRefresh,
    });
    return res.json(data);
  } catch (error) {
    console.error('Error fetching IPO subscription:', error);
    return res.status(502).json({
      error: 'Subscription breakdown is temporarily unavailable',
      detail: error.message,
    });
  }
});

export default router;
