import { describe, it, expect, beforeEach } from 'vitest';
import app from '../index';
import { createMockKV } from './kv-mock';

const API_SECRET = 'test-secret';

function createEnv() {
  return {
    CARDS: createMockKV(),
    API_SECRET,
  };
}

function authHeaders(extra: Record<string, string> = {}) {
  return {
    'Content-Type': 'application/json',
    'x-api-secret': API_SECRET,
    ...extra,
  };
}

function makeCard(overrides: Partial<{
  id: string;
  userId: string;
  company: string;
  role: string;
  url: string;
  status: string;
  createdAt: string;
  statusChangedAt: string;
}> = {}) {
  return {
    id: overrides.id ?? 'card-1',
    userId: overrides.userId ?? 'user-1',
    company: overrides.company ?? 'Acme Corp',
    role: overrides.role ?? 'Software Engineer',
    url: overrides.url ?? 'https://example.com/job',
    status: overrides.status ?? 'TO_APPLY',
    createdAt: overrides.createdAt ?? '2026-04-02T00:00:00.000Z',
    statusChangedAt: overrides.statusChangedAt ?? '2026-04-02T00:00:00.000Z',
  };
}

describe('Worker API', () => {
  let env: ReturnType<typeof createEnv>;

  beforeEach(() => {
    env = createEnv();
  });

  describe('Auth middleware', () => {
    it('rejects requests without x-api-secret', async () => {
      const res = await app.request('/', { method: 'GET' }, env);
      expect(res.status).toBe(401);
      const body = await res.json();
      expect(body.error).toBe('Unauthorized');
    });

    it('rejects requests with wrong x-api-secret', async () => {
      const res = await app.request('/', {
        method: 'GET',
        headers: { 'x-api-secret': 'wrong-secret' },
      }, env);
      expect(res.status).toBe(401);
    });

    it('allows requests with correct x-api-secret', async () => {
      const res = await app.request('/', {
        method: 'GET',
        headers: authHeaders(),
      }, env);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.status).toBe('ok');
    });
  });

  describe('POST /cards', () => {
    it('creates a card and returns 201', async () => {
      const card = makeCard();
      const res = await app.request('/cards', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(card),
      }, env);
      expect(res.status).toBe(201);
      const body = await res.json();
      expect(body.id).toBe('card-1');
      expect(body.company).toBe('Acme Corp');
    });

    it('rejects invalid card data', async () => {
      const res = await app.request('/cards', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ id: 'card-1' }),
      }, env);
      expect(res.status).toBe(400);
    });

    it('rejects invalid status value', async () => {
      const card = makeCard({ status: 'INVALID_STATUS' });
      const res = await app.request('/cards', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(card),
      }, env);
      expect(res.status).toBe(400);
    });
  });

  describe('GET /cards/:userId', () => {
    it('returns empty array for user with no cards', async () => {
      const res = await app.request('/cards/user-1', {
        method: 'GET',
        headers: authHeaders(),
      }, env);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body).toEqual([]);
    });

    it('returns all cards for a user', async () => {
      const card1 = makeCard({ id: 'c1' });
      const card2 = makeCard({ id: 'c2', company: 'Beta Inc' });
      await env.CARDS.put('user-1:c1', JSON.stringify(card1));
      await env.CARDS.put('user-1:c2', JSON.stringify(card2));

      const res = await app.request('/cards/user-1', {
        method: 'GET',
        headers: authHeaders(),
      }, env);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body).toHaveLength(2);
    });

    it('does not return cards from another user', async () => {
      await env.CARDS.put('user-2:c1', JSON.stringify(makeCard({ userId: 'user-2' })));

      const res = await app.request('/cards/user-1', {
        method: 'GET',
        headers: authHeaders(),
      }, env);
      const body = await res.json();
      expect(body).toHaveLength(0);
    });
  });

  describe('GET /cards/:userId/:cardId', () => {
    it('returns a specific card', async () => {
      const card = makeCard();
      await env.CARDS.put('user-1:card-1', JSON.stringify(card));

      const res = await app.request('/cards/user-1/card-1', {
        method: 'GET',
        headers: authHeaders(),
      }, env);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.id).toBe('card-1');
    });

    it('returns 404 for nonexistent card', async () => {
      const res = await app.request('/cards/user-1/nonexistent', {
        method: 'GET',
        headers: authHeaders(),
      }, env);
      expect(res.status).toBe(404);
    });
  });

  describe('PUT /cards/:userId/:cardId', () => {
    it('updates an existing card', async () => {
      const card = makeCard();
      await env.CARDS.put('user-1:card-1', JSON.stringify(card));

      const updated = { ...card, role: 'Senior Engineer' };
      const res = await app.request('/cards/user-1/card-1', {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(updated),
      }, env);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.role).toBe('Senior Engineer');
    });

    it('returns 404 for nonexistent card', async () => {
      const card = makeCard();
      const res = await app.request('/cards/user-1/card-1', {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(card),
      }, env);
      expect(res.status).toBe(404);
    });

    it('returns 400 when path/body userId mismatch', async () => {
      const card = makeCard({ userId: 'user-999' });
      await env.CARDS.put('user-1:card-1', JSON.stringify(makeCard()));

      const res = await app.request('/cards/user-1/card-1', {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(card),
      }, env);
      expect(res.status).toBe(400);
    });
  });

  describe('DELETE /cards/:userId/:cardId', () => {
    it('deletes an existing card', async () => {
      await env.CARDS.put('user-1:card-1', JSON.stringify(makeCard()));

      const res = await app.request('/cards/user-1/card-1', {
        method: 'DELETE',
        headers: authHeaders(),
      }, env);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);

      const check = await env.CARDS.get('user-1:card-1');
      expect(check).toBeNull();
    });

    it('returns 404 for nonexistent card', async () => {
      const res = await app.request('/cards/user-1/nonexistent', {
        method: 'DELETE',
        headers: authHeaders(),
      }, env);
      expect(res.status).toBe(404);
    });
  });
});
