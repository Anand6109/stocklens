try {
  process.loadEnvFile();
} catch {
  // .env file is optional if environment variables are already set
}

export const PORT = process.env.PORT || 5002;
export const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/stocklens';
export const JWT_SECRET = process.env.JWT_SECRET || 'stocklens_jwt_secret_2024_change_in_prod';
export const FRONTEND_URL = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');

export const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
export const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';
export const GOOGLE_REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI || `${FRONTEND_URL}/api/auth/google/callback`;

export const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
export const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'StockLens <onboarding@resend.dev>';

export function isGoogleOAuthConfigured() {
  return Boolean(
    GOOGLE_CLIENT_ID &&
    GOOGLE_CLIENT_SECRET &&
    !GOOGLE_CLIENT_ID.startsWith('your_') &&
    !GOOGLE_CLIENT_SECRET.startsWith('your_'),
  );
}
