import { Router } from 'express';

const router = Router();

// Basic health check routes so we can verify the backend server is alive
router.get(['/', '/api/health'], (_req, res) => {
  res.json({
    status: 'ok',
    service: 'StockLens public-web research & metrics agent',
  });
});

export default router;
