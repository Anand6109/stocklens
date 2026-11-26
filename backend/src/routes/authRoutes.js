import crypto from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {
  FRONTEND_URL,
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  GOOGLE_REDIRECT_URI,
  JWT_SECRET,
  isGoogleOAuthConfigured,
} from '../config/env.js';
import { getDb } from '../config/db.js';
import { requireAuth, signAuthToken } from '../middleware/auth.js';

const router = Router();

/**
 * POST /api/auth/register
 * Creates a new email/password account in MongoDB and returns { token, user }.
 */
router.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    const db = getDb();
    if (!db) {
      return res.status(503).json({ error: 'Database not connected' });
    }

    const normalizedEmail = email.toLowerCase();
    const existing = await db.collection('users').findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    // Hash the password before saving (never store plain-text passwords)
    const passwordHash = await bcrypt.hash(password, 12);
    const result = await db.collection('users').insertOne({
      email: normalizedEmail,
      passwordHash,
      watchlist: [],
      createdAt: new Date(),
    });

    const userId = result.insertedId.toString();
    const token = signAuthToken(userId, normalizedEmail);
    return res.status(201).json({ token, user: { id: userId, email: normalizedEmail } });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    return res.status(500).json({ error: 'Registration failed' });
  }
});

/**
 * POST /api/auth/login
 * Verifies email/password credentials and returns { token, user }.
 */
router.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const db = getDb();
    if (!db) {
      return res.status(503).json({ error: 'Database not connected' });
    }

    const user = await db.collection('users').findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Accounts created via Google Sign-In do not have a passwordHash
    if (!user.passwordHash) {
      return res.status(401).json({
        error: 'This account uses Google Sign-In. Please continue with Google.',
      });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const userId = user._id.toString();
    const token = signAuthToken(userId, user.email);
    return res.json({
      token,
      user: { id: userId, email: user.email, name: user.name || '' },
    });
  } catch {
    return res.status(500).json({ error: 'Login failed' });
  }
});

/**
 * GET /api/auth/me
 * Protected route: returns the logged-in user's basic info from their JWT.
 */
router.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: { id: req.user.userId, email: req.user.email } });
});

/**
 * GET /api/auth/google?mode=login|signup
 * Step 1 of Google OAuth 2.0: redirects the browser to Google's consent screen.
 */
router.get('/api/auth/google', (req, res) => {
  const mode = req.query.mode === 'signup' ? 'signup' : 'login';
  const fallbackPage = mode === 'signup' ? 'signup' : 'login';

  if (!isGoogleOAuthConfigured()) {
    const msg = 'Google OAuth is not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to backend/.env.';
    return res.redirect(`${FRONTEND_URL}/${fallbackPage}?error=${encodeURIComponent(msg)}`);
  }

  // Sign a short-lived state JWT to prevent CSRF attacks during the OAuth redirect
  const state = jwt.sign(
    { nonce: crypto.randomBytes(16).toString('hex'), mode },
    JWT_SECRET,
    { expiresIn: '10m' },
  );

  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: GOOGLE_REDIRECT_URI,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'online',
    prompt: 'select_account',
    state,
  });

  return res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

/**
 * GET /api/auth/google/callback
 * Step 2 of Google OAuth 2.0: exchanges Google's code for user info,
 * finds/creates the user in MongoDB, issues a StockLens JWT, and redirects to the frontend.
 */
router.get('/api/auth/google/callback', async (req, res) => {
  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const state = typeof req.query.state === 'string' ? req.query.state : '';
  const oauthError = typeof req.query.error === 'string' ? req.query.error : '';

  let fallbackPage = 'login';
  if (state) {
    try {
      const decodedState = jwt.verify(state, JWT_SECRET);
      if (decodedState?.mode === 'signup') fallbackPage = 'signup';
    } catch {
      return res.redirect(
        `${FRONTEND_URL}/login?error=${encodeURIComponent('Invalid or expired Google sign-in session. Please try again.')}`,
      );
    }
  } else {
    return res.redirect(
      `${FRONTEND_URL}/login?error=${encodeURIComponent('Missing OAuth state. Please try again.')}`,
    );
  }

  if (oauthError) {
    return res.redirect(
      `${FRONTEND_URL}/${fallbackPage}?error=${encodeURIComponent('Google sign-in was cancelled.')}`,
    );
  }

  if (!code || !isGoogleOAuthConfigured()) {
    return res.redirect(
      `${FRONTEND_URL}/${fallbackPage}?error=${encodeURIComponent('Google sign-in could not be completed.')}`,
    );
  }

  const db = getDb();
  if (!db) {
    return res.redirect(
      `${FRONTEND_URL}/${fallbackPage}?error=${encodeURIComponent('Database not connected. Please try again shortly.')}`,
    );
  }

  try {
    // 1. Exchange the temporary authorization code for a Google access token
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: GOOGLE_REDIRECT_URI,
        grant_type: 'authorization_code',
      }),
      signal: AbortSignal.timeout(10000),
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      return res.redirect(
        `${FRONTEND_URL}/${fallbackPage}?error=${encodeURIComponent('Failed to exchange Google authorization code.')}`,
      );
    }

    // 2. Fetch the user's Google profile (email, name, Google sub ID)
    const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
      signal: AbortSignal.timeout(10000),
    });

    const profile = await profileRes.json();
    if (!profileRes.ok || !profile.email) {
      return res.redirect(
        `${FRONTEND_URL}/${fallbackPage}?error=${encodeURIComponent('Could not retrieve email from Google.')}`,
      );
    }

    if (profile.email_verified === false) {
      return res.redirect(
        `${FRONTEND_URL}/${fallbackPage}?error=${encodeURIComponent('Please verify your Google email address first.')}`,
      );
    }

    // 3. Find existing user or create a new one in MongoDB
    const normalizedEmail = profile.email.toLowerCase();
    const user = await db.collection('users').findOne({
      $or: [{ googleId: profile.sub }, { email: normalizedEmail }],
    });

    let userId;
    if (user) {
      userId = user._id.toString();
      if (!user.googleId || (!user.name && profile.name)) {
        await db.collection('users').updateOne(
          { _id: user._id },
          {
            $set: {
              googleId: profile.sub,
              ...(profile.name && !user.name ? { name: profile.name } : {}),
            },
          },
        );
      }
    } else {
      const result = await db.collection('users').insertOne({
        email: normalizedEmail,
        googleId: profile.sub,
        name: profile.name || '',
        authProvider: 'google',
        watchlist: [],
        createdAt: new Date(),
      });
      userId = result.insertedId.toString();
    }

    // 4. Issue our StockLens JWT and pass it to the frontend via URL hash (#)
    const authUser = {
      id: userId,
      email: normalizedEmail,
      name: profile.name || user?.name || '',
    };
    const token = signAuthToken(userId, normalizedEmail);
    const fragment = new URLSearchParams({
      token,
      user: JSON.stringify(authUser),
    }).toString();

    return res.redirect(`${FRONTEND_URL}/auth/callback#${fragment}`);
  } catch (err) {
    console.error('Google OAuth callback error:', err);
    return res.redirect(
      `${FRONTEND_URL}/${fallbackPage}?error=${encodeURIComponent('Google sign-in failed. Please try again.')}`,
    );
  }
});

export default router;
