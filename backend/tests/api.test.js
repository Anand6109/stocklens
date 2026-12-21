import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

let server;
let baseUrl;

before(async () => {
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const address = server.address();
      baseUrl = `http://127.0.0.1:${address.port}`;
      resolve();
    });
  });
});

after(async () => {
  if (!server) return;
  await new Promise((resolve) => server.close(resolve));
});

async function requestJson(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const body = await res.json();
  return { status: res.status, body };
}

describe('StockLens Backend API', () => {
  it('GET /api/health returns service ok', async () => {
    const { status, body } = await requestJson('/api/health');
    assert.equal(status, 200);
    assert.equal(body.status, 'ok');
    assert.ok(body.service);
  });

  it('GET unknown endpoint returns 404 JSON', async () => {
    const { status, body } = await requestJson('/api/does-not-exist');
    assert.equal(status, 404);
    assert.equal(body.error, 'Endpoint not found');
  });

  it('GET /api/chart validates required ticker', async () => {
    const { status, body } = await requestJson('/api/chart');
    assert.equal(status, 400);
    assert.equal(body.error, 'Ticker is required');
  });

  it('GET /api/research validates required company name', async () => {
    const { status, body } = await requestJson('/api/research');
    assert.equal(status, 400);
    assert.equal(body.error, 'Company name is required');
  });

  it('GET /api/ipos route is mounted and returns 200 or 502', async () => {
    const { status, body } = await requestJson('/api/ipos');
    assert.ok(status === 200 || status === 502);
    if (status === 200) {
      assert.ok(Array.isArray(body.items));
    } else {
      assert.ok(body.error);
    }
  });

  it('GET /api/ipos/history validates required id and returns structured response', async () => {
    const missing = await requestJson('/api/ipos/history');
    assert.equal(missing.status, 400);
    assert.equal(missing.body.error, 'IPO id is required');

    const withId = await requestJson('/api/ipos/history?id=sample-ipo-1');
    assert.ok(withId.status === 200 || withId.status === 502);
    if (withId.status === 200) {
      assert.ok(Array.isArray(withId.body.items));
    }
  });

  it('GET /api/ipos/subscription validates required id and returns structured response', async () => {
    const missing = await requestJson('/api/ipos/subscription');
    assert.equal(missing.status, 400);
    assert.equal(missing.body.error, 'IPO id is required');

    const withId = await requestJson('/api/ipos/subscription?id=sample-ipo-1&lot=100');
    assert.ok(withId.status === 200 || withId.status === 502);
    if (withId.status === 200) {
      assert.ok(Array.isArray(withId.body.rows));
    }
  });

  it('POST /api/auth/register validates required fields and password length', async () => {
    const missing = await requestJson('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email: 'test@example.com' }),
    });
    assert.equal(missing.status, 400);

    const shortPw = await requestJson('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email: 'test@example.com', password: '123' }),
    });
    assert.equal(shortPw.status, 400);
  });

  it('POST /api/auth/login validates required fields', async () => {
    const { status, body } = await requestJson('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: '' }),
    });
    assert.equal(status, 400);
    assert.equal(body.error, 'Email and password are required');
  });

  it('POST /api/auth/forgot-password validates email format', async () => {
    const { status, body } = await requestJson('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email: 'not-an-email' }),
    });
    assert.equal(status, 400);
    assert.equal(body.error, 'Please enter a valid email address');
  });

  it('POST /api/auth/reset-password validates token and password', async () => {
    const missingToken = await requestJson('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ password: 'newpassword123' }),
    });
    assert.equal(missingToken.status, 400);

    const shortPw = await requestJson('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token: 'abc', password: 'short' }),
    });
    assert.equal(shortPw.status, 400);
  });

  it('Protected watchlist routes require authentication', async () => {
    const stocks = await requestJson('/api/watchlist');
    assert.equal(stocks.status, 401);

    const ipos = await requestJson('/api/watchlist/ipos');
    assert.equal(ipos.status, 401);
  });
});
