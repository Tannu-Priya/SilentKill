const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const app = require('../src/app');

const startEphemeralServer = () =>
  new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });

const requestJson = async (url, options = {}) => {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const body = await response.json();
  return { status: response.status, body };
};

test('GET /api/health returns 200 and service status', async () => {
  const { server, baseUrl } = await startEphemeralServer();
  try {
    const { status, body } = await requestJson(`${baseUrl}/api/health`);
    assert.equal(status, 200);
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'silentkill-api');
  } finally {
    server.close();
  }
});

test('validateObjectId rejects malformed IDs with 400 across all :id routes', async () => {
  const { server, baseUrl } = await startEphemeralServer();
  try {
    const routes = [
      { method: 'GET', path: '/api/subscriptions/not-a-valid-id' },
      { method: 'PATCH', path: '/api/subscriptions/12345', body: JSON.stringify({ cost: 10 }) },
      { method: 'PATCH', path: '/api/subscriptions/bad-id/kill' },
      { method: 'DELETE', path: '/api/subscriptions/bad-id' },
    ];

    for (const route of routes) {
      const { status, body } = await requestJson(`${baseUrl}${route.path}`, {
        method: route.method,
        body: route.body,
      });
      assert.equal(status, 400, `${route.method} ${route.path} should return 400`);
      assert.equal(body.success, false);
    }
  } finally {
    server.close();
  }
});

test('POST /api/subscriptions rejects bad payloads with 400 before hitting DB', async () => {
  const { server, baseUrl } = await startEphemeralServer();
  try {
    const { status, body } = await requestJson(`${baseUrl}/api/subscriptions`, {
      method: 'POST',
      body: JSON.stringify({
        name: '',
        cost: -10,
        renewalDate: 'not-a-date',
        cancelUrl: 'javascript:alert(1)',
      }),
    });
    assert.equal(status, 400);
    assert.equal(body.success, false);
    assert.ok(Array.isArray(body.details));
    assert.ok(body.details.length >= 3);
  } finally {
    server.close();
  }
});

test('POST /api/subscriptions blocks creating directly as killed', async () => {
  const { server, baseUrl } = await startEphemeralServer();
  try {
    const { status, body } = await requestJson(`${baseUrl}/api/subscriptions`, {
      method: 'POST',
      body: JSON.stringify({
        name: 'Bypass Test',
        cost: 20,
        billingCycle: 'monthly',
        renewalDate: '2026-12-30T00:00:00.000Z',
        status: 'killed',
      }),
    });
    assert.equal(status, 400);
    assert.equal(body.success, false);
  } finally {
    server.close();
  }
});

test('unknown route returns 404 without leaking stack trace', async () => {
  const { server, baseUrl } = await startEphemeralServer();
  try {
    const { status, body } = await requestJson(`${baseUrl}/api/does-not-exist`);
    assert.equal(status, 404);
    assert.equal(body.success, false);
    assert.equal(body.stack, undefined);
  } finally {
    server.close();
  }
});
