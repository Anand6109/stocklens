import express from 'express';
import cors from 'cors';
import healthRoutes from './routes/healthRoutes.js';
import marketRoutes from './routes/marketRoutes.js';
import authRoutes from './routes/authRoutes.js';
import watchlistRoutes from './routes/watchlistRoutes.js';

/**
 * Builds and configures the Express application:
 * 1. Global middleware (CORS + JSON body parsing)
 * 2. Feature route modules
 * 3. 404 fallback + central error handler
 */
export function createApp() {
  const app = express();

  // Allow cross-origin requests and parse incoming JSON request bodies into req.body
  app.use(cors());
  app.use(express.json());

  // Mount feature routers
  app.use(healthRoutes);
  app.use(marketRoutes);
  app.use(authRoutes);
  app.use(watchlistRoutes);

  // Fallback for unknown endpoints
  app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
  });

  // Central error handler so unhandled errors return clean JSON instead of HTML
  app.use((err, _req, res, _next) => {
    console.error('Unhandled server error:', err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
