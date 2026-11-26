# StockLens

Modern, real-time Indian stock research and clarity platform.

## Features

- **Instant Stock Search**: Search across 2,620+ NSE stocks with keyboard navigation and auto-clearing input after selection.
- **Live Financials & 9-Ratio Matrix**: Fetches live stock prices (Yahoo Finance) and fundamental ratios (`Market Cap`, `Current Price`, `High / Low`, `Stock P/E`, `Book Value`, `Dividend Yield`, `ROCE`, `ROE`, `Face Value`), BSE code, and specific **Industry** (Screener.in with Yahoo Finance fallback).
- **Live News & Corporate Events**: Aggregates and classifies recent company news, earnings/results, dividends, and meetings via Google News RSS.
- **Authentication (Email/Password + Google OAuth 2.0)**:
  - Standard email/password sign-up and login with `bcryptjs` password hashing and 30-day JWTs.
  - Google OAuth 2.0 sign-up/login flow (`/api/auth/google` → `/api/auth/google/callback` → `/auth/callback`).
- **Profile Avatar & Watchlist**:
  - Logged-in navbar displays a circular initials avatar (e.g. `AS`) with a dropdown for **Watchlist**, **Subscription**, and **Logout**.
  - Per-user watchlist persisted in MongoDB.

## Project Structure

```text
Stocklens/
├── frontend/                   # React + TypeScript + Vite + Tailwind CSS
│   ├── src/
│   │   ├── components/         # Navbar (profile menu), SearchBar, WatchlistWidget, company views
│   │   ├── contexts/           # AuthContext (JWT + user session in localStorage)
│   │   ├── pages/              # HomePage, CompanyPage, LoginPage, SignupPage, AuthCallbackPage, SubscriptionPage
│   │   ├── services/           # stockApi.ts, newsApi.ts, watchlistApi.ts, nseSearch.ts
│   │   └── data/               # NSE stock dataset & fallback company profiles
│   ├── .env                    # Frontend environment configuration
│   ├── package.json            # Frontend dependencies & scripts
│   └── vite.config.ts          # Vite configuration & /api/* proxy to port 5002
│
├── backend/                    # Node.js HTTP API server (port 5002)
│   ├── server.js               # Auth, Google OAuth 2.0, Watchlist, Live Metrics & Research endpoints
│   ├── .env                    # Backend environment variables (not committed)
│   ├── .env.example            # Environment variable template
│   ├── package.json            # Backend dependencies & scripts
│   └── README.md
│
└── package.json                # Root workspace scripts
```

## Environment Setup

Copy `backend/.env.example` to `backend/.env` and configure:

```env
PORT=5002
MONGO_URI=mongodb://127.0.0.1:27017/stocklens
JWT_SECRET=change_this_to_a_long_random_secret
FRONTEND_URL=http://localhost:5173
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here
GOOGLE_REDIRECT_URI=http://localhost:5173/api/auth/google/callback
```

For Google OAuth 2.0, add `http://localhost:5173/api/auth/google/callback` under **Authorized redirect URIs** in Google Cloud Console.

## API Endpoints

- `GET /api/health` — Service health check
- `POST /api/auth/register` — Email/password sign-up (`{ email, password }`)
- `POST /api/auth/login` — Email/password login (`{ email, password }`)
- `GET /api/auth/me` — Verify Bearer JWT and return current user
- `GET /api/auth/google` — Start Google OAuth 2.0 flow (`?mode=login|signup`)
- `GET /api/auth/google/callback` — Handle Google OAuth callback and issue JWT
- `GET /api/watchlist` — Get authenticated user's watchlist
- `POST /api/watchlist/add` — Add ticker to watchlist
- `DELETE /api/watchlist/remove` — Remove ticker from watchlist
- `GET /api/metrics?name=...&ticker=...` — Live price, industry, BSE code, and 9-ratio matrix
- `GET /api/research?name=...&ticker=...` — Live company news and classified events

## Data Storage

- **MongoDB (`stocklens.users`)**: Stores user accounts (`email`, `passwordHash` or `googleId`/`name`/`authProvider`) and per-user `watchlist` items.
- **Browser `localStorage`**: Stores `sl_token` and `sl_user` for active sessions.
- **Live On-Demand Data**: Stock prices, financial ratios, industry, and news are fetched live on demand from public web endpoints (no market-data caching in MongoDB).

## Getting Started

Make sure MongoDB is running locally at `MONGO_URI`, then run from the project root:

```bash
# Run both frontend (5173) and backend (5002)
npm run dev:all

# Or run separately:
npm run dev           # Frontend only
npm run dev:backend   # Backend only
npm run build         # Production frontend build
```
