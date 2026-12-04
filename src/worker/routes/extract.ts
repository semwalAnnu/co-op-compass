import { Hono } from 'hono';
import { ExtractRequestSchema, type ExtractResult } from '../../shared/contract';
import type { AppEnv } from '../env';
import { isBlockedUrl } from '../lib/hostGuard';
import { fromMicrolink } from '../lib/jobPosting';
import { validate } from '../middleware/errors';

const FREE_ENDPOINT = 'https://api.microlink.io/';
const PRO_ENDPOINT = 'https://pro.microlink.io/';
const CONCURRENCY = 5;

async function extractOne(url: string, timeoutMs: number, apiKey?: string): Promise<ExtractResult> {
  if (isBlockedUrl(url)) return { ok: false, url, error: 'URL not allowed' };

  const endpoint = apiKey ? PRO_ENDPOINT : FREE_ENDPOINT;
  const headers: Record<string, string> = apiKey ? { 'x-api-key': apiKey } : {};
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const query = new URLSearchParams({
      url,
      'data.jsonld.selectorAll': 'script[type="application/ld+json"]',
      'data.jsonld.attr': 'text',
    });
    const res = await fetch(`${endpoint}?${query}`, { headers, signal: controller.signal });
    if (!res.ok) return { ok: false, url, error: `Lookup failed (${res.status})` };
    const body = (await res.json()) as { status?: string; data?: unknown };
    if (body.status !== 'success') return { ok: false, url, error: 'Lookup failed' };
    return { ok: true, url, ...fromMicrolink(url, body.data) };
  } catch (err) {
    const timedOut = controller.signal.aborted || (err instanceof Error && err.name === 'AbortError');
    return { ok: false, url, error: timedOut ? 'Timed out' : 'Lookup failed' };
  } finally {
    clearTimeout(timer);
  }
}

async function mapWithConcurrency<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

export function extract({ timeoutMs = 8000 }: { timeoutMs?: number } = {}) {
  return new Hono<AppEnv>().post('/', validate('json', ExtractRequestSchema), async (c) => {
    const { urls } = c.req.valid('json');
    const apiKey = c.env.MICROLINK_API_KEY;
    return c.json(await mapWithConcurrency(urls, CONCURRENCY, (url) => extractOne(url, timeoutMs, apiKey)));
  });
}
