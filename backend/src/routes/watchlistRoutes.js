import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { getDb } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Every watchlist endpoint requires a valid logged-in user (JWT)
router.use('/api/watchlist', requireAuth);

/**
 * GET /api/watchlist
 * Returns the logged-in user's saved watchlist items.
 */
router.get('/api/watchlist', async (req, res) => {
  const db = getDb();
  if (!db) return res.status(503).json({ error: 'Database not connected' });

  try {
    const user = await db.collection('users').findOne(
      { _id: new ObjectId(req.user.userId) },
      { projection: { watchlist: 1 } },
    );
    return res.json({ watchlist: user?.watchlist ?? [] });
  } catch {
    return res.status(500).json({ error: 'Failed to fetch watchlist' });
  }
});

/**
 * POST /api/watchlist/add
 * Adds a stock ({ ticker, name }) to the user's watchlist if not already present.
 */
router.post('/api/watchlist/add', async (req, res) => {
  const db = getDb();
  if (!db) return res.status(503).json({ error: 'Database not connected' });

  try {
    const { ticker, name } = req.body || {};
    if (!ticker) {
      return res.status(400).json({ error: 'Ticker is required' });
    }

    await db.collection('users').updateOne(
      { _id: new ObjectId(req.user.userId), 'watchlist.ticker': { $ne: ticker } },
      { $push: { watchlist: { ticker, name: name || ticker, addedAt: new Date().toISOString() } } },
    );
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: 'Failed to add to watchlist' });
  }
});

/**
 * DELETE /api/watchlist/remove
 * Removes a stock ({ ticker }) from the user's watchlist.
 */
router.delete('/api/watchlist/remove', async (req, res) => {
  const db = getDb();
  if (!db) return res.status(503).json({ error: 'Database not connected' });

  try {
    const { ticker } = req.body || {};
    if (!ticker) {
      return res.status(400).json({ error: 'Ticker is required' });
    }

    await db.collection('users').updateOne(
      { _id: new ObjectId(req.user.userId) },
      { $pull: { watchlist: { ticker } } },
    );
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: 'Failed to remove from watchlist' });
  }
});

export default router;
