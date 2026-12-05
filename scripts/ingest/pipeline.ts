import { SyncResultSchema, type IngestJob, type SyncCompanyJobsInput, type SyncResult } from '../../src/shared/contract';

type SyncPayload = SyncCompanyJobsInput & { truncated?: boolean };
import { FETCHERS, HttpError } from './fetchers';
import { normalizePostings } from './normalize';
import type { Company } from './types';

export type { Company } from './types';

export const CONCURRENCY = 6;
const MAX_JOBS_PER_COMPANY = 500;
const RETRY_DELAY_MS = 2_000;
const SYNC_TIMEOUT_MS = 30_000;
const MAX_FETCH_FAILURE_RATE = 0.2;

export interface IngestDeps {
  fetch: typeof fetch;
  env: Record<string, string | undefined>;
  companies: Company[];
  log: (line: string) => void;
  sleep: (ms: number) => Promise<void>;
}

interface Outcome {
  company: Company;
  fetched: number;
  kept: number;
  invalid: number;
  jobs: IngestJob[];
  result?: SyncResult;
  error?: string;
  failure?: 'fetch' | 'sync';
  skipped?: string;
}

interface Options {
  dryRun: boolean;
  only: Set<string> | null;
}

export function parseArgs(argv: string[]): Options {
  let only: Set<string> | null = null;
  for (const arg of argv) {
    if (arg.startsWith('--only=')) {
      only = new Set(
        arg
          .slice('--only='.length)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      );
    }
  }
  return { dryRun: argv.includes('--dry-run'), only };
}

const describeError = (err: unknown) =>
  err instanceof HttpError ? `HTTP ${err.status}` : err instanceof Error ? err.message : String(err);

// Missing boards and bad requests will not fix themselves, so only network errors and 5xx/429 get a second try.
const retryable = (err: unknown) => !(err instanceof HttpError) || err.status >= 500 || err.status === 429;

async function withRetry<T>(task: () => Promise<T>, sleep: IngestDeps['sleep']): Promise<T> {
  try {
    return await task();
  } catch (err) {
    if (!retryable(err)) throw err;
    await sleep(RETRY_DELAY_MS + Math.floor(Math.random() * 1_000));
    return task();
  }
}

export async function mapPool<T, R>(items: T[], limit: number, worker: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const lanes = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await worker(items[index]);
    }
  });
  await Promise.all(lanes);
  return results;
}

function newestFirst(jobs: IngestJob[]): IngestJob[] {
  return [...jobs].sort((a, b) => (b.postedAt ?? '').localeCompare(a.postedAt ?? ''));
}

async function callWorker(deps: IngestDeps, path: string, body?: unknown): Promise<Response> {
  const url = `${(deps.env.WORKER_URL ?? '').replace(/\/+$/, '')}${path}`;
  const res = await deps.fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${deps.env.INGEST_SECRET}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(SYNC_TIMEOUT_MS),
  });
  if (!res.ok) throw new HttpError(res.status, url);
  return res;
}

async function postSync(deps: IngestDeps, payload: SyncPayload): Promise<SyncResult> {
  const res = await callWorker(deps, '/internal/jobs/sync', payload);
  return SyncResultSchema.parse(await res.json());
}

async function reportFetchError(deps: IngestDeps, company: Company, error: string) {
  try {
    await callWorker(deps, '/internal/jobs/source-error', {
      source: company.source,
      companySlug: company.slug,
      company: company.company,
      error,
    });
  } catch (err) {
    deps.log(`${company.slug}: could not record the error (${describeError(err)})`);
  }
}

async function processCompany(company: Company, options: Options, deps: IngestDeps): Promise<Outcome> {
  const outcome: Outcome = { company, fetched: 0, kept: 0, invalid: 0, jobs: [] };
  let truncated = false;
  try {
    const postings = await withRetry(() => FETCHERS[company.source](company.slug, { fetch: deps.fetch }), deps.sleep);
    const { jobs, invalid } = normalizePostings(postings);
    outcome.fetched = postings.length;
    outcome.invalid = invalid;
    truncated = jobs.length > MAX_JOBS_PER_COMPANY;
    outcome.jobs = truncated ? newestFirst(jobs).slice(0, MAX_JOBS_PER_COMPANY) : jobs;
    outcome.kept = outcome.jobs.length;
    if (invalid > 0) deps.log(`${company.slug}: dropped ${invalid} postings that failed validation`);
    if (jobs.length > MAX_JOBS_PER_COMPANY) {
      deps.log(`${company.slug}: ${jobs.length} matching postings, sending the newest ${MAX_JOBS_PER_COMPANY}`);
    }
  } catch (err) {
    outcome.error = `fetch failed: ${describeError(err)}`;
    outcome.failure = 'fetch';
    if (!options.dryRun) await reportFetchError(deps, company, outcome.error);
    return outcome;
  }

  if (outcome.fetched === 0) {
    outcome.skipped = 'empty board, skipped';
    deps.log(`${company.slug}: empty board, skipped`);
    return outcome;
  }

  if (options.dryRun) return outcome;

  try {
    outcome.result = await withRetry(
      () =>
        postSync(deps, {
          source: company.source,
          companySlug: company.slug,
          company: company.company,
          jobs: outcome.jobs,
          ...(truncated ? { truncated: true } : {}),
        }),
      deps.sleep,
    );
  } catch (err) {
    outcome.error = `sync failed: ${describeError(err)}`;
    outcome.failure = 'sync';
  }
  return outcome;
}

function table(rows: string[][]): string {
  const widths = rows[0].map((_, col) => Math.max(...rows.map((r) => r[col].length)));
  return rows.map((r) => r.map((cell, col) => cell.padEnd(widths[col])).join('  ').trimEnd()).join('\n');
}

function summarize(outcomes: Outcome[], options: Options): string {
  const header = options.dryRun
    ? ['company', 'source', 'slug', 'fetched', 'kept', 'invalid', 'status']
    : ['company', 'source', 'slug', 'fetched', 'kept', 'inserted', 'updated', 'unchanged', 'deactivated', 'status'];
  const rows = outcomes.map((o) => {
    const base = [o.company.company, o.company.source, o.company.slug, String(o.fetched), String(o.kept)];
    const status = o.error ?? o.skipped ?? 'ok';
    if (options.dryRun) return [...base, String(o.invalid), status];
    const r = o.result;
    return [
      ...base,
      String(r?.inserted ?? '-'),
      String(r?.updated ?? '-'),
      String(r?.unchanged ?? '-'),
      String(r?.deactivated ?? '-'),
      status,
    ];
  });
  return table([header, ...rows]);
}

export async function runIngest(argv: string[], deps: IngestDeps): Promise<number> {
  const options = parseArgs(argv);

  if (!options.dryRun && (!deps.env.WORKER_URL || !deps.env.INGEST_SECRET)) {
    deps.log('WORKER_URL and INGEST_SECRET must be set (or pass --dry-run).');
    return 1;
  }

  const companies = options.only ? deps.companies.filter((c) => options.only?.has(c.slug)) : deps.companies;
  if (companies.length === 0) {
    deps.log('No companies to process.');
    return 1;
  }

  const started = Date.now();
  const outcomes = await mapPool(companies, CONCURRENCY, (company) => processCompany(company, options, deps));
  const failed = outcomes.filter((o) => o.error);
  const fetchFailures = outcomes.filter((o) => o.failure === 'fetch').length;
  const syncFailures = outcomes.filter((o) => o.failure === 'sync').length;

  deps.log(summarize(outcomes, options));
  const kept = outcomes.reduce((n, o) => n + o.kept, 0);
  deps.log(
    `\n${outcomes.length} companies, ${failed.length} failed, ${kept} jobs kept, ${((Date.now() - started) / 1000).toFixed(1)}s`,
  );

  if (options.dryRun) {
    const samples = outcomes.flatMap((o) => o.jobs).slice(0, 3);
    deps.log(`\nSample jobs:\n${JSON.stringify(samples, null, 2)}`);
  }

  if (syncFailures > 0 || fetchFailures / outcomes.length > MAX_FETCH_FAILURE_RATE) {
    deps.log(`Run failed: ${syncFailures} sync failures, ${fetchFailures} fetch failures.`);
    return 1;
  }
  if (options.dryRun) return 0;

  try {
    const res = await callWorker(deps, '/internal/jobs/prune');
    const pruned = (await res.json()) as { deactivated: number; purged: number };
    deps.log(`Pruned: ${pruned.deactivated} deactivated, ${pruned.purged} purged.`);
  } catch (err) {
    deps.log(`Prune failed: ${describeError(err)}`);
    return 1;
  }
  return 0;
}
