export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly url: string,
  ) {
    super(`HTTP ${status} from ${url}`);
  }
}

// A 200 with the wrong body must not look like an empty board, or the company's jobs get deactivated.
export class ShapeError extends Error {
  constructor(source: string) {
    super(`Unexpected ${source} response shape`);
  }
}

export async function getJson(url: string, timeoutMs: number, fetchImpl: typeof fetch = fetch): Promise<unknown> {
  const res = await fetchImpl(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'co-op-compass-ingest' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new HttpError(res.status, url);
  return res.json();
}
