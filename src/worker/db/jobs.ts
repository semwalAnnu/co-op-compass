import type { D1Database, D1PreparedStatement } from '@cloudflare/workers-types';
import type {
  IngestJob,
  JobLevel,
  JobsResponse,
  Profile,
  SyncCompanyJobsInput,
  SyncResult,
  UpdateProfileInput,
} from '../../shared/contract';
import { normalizeSkill } from '../../shared/skills';
import { toJob, toProfile, type JobRow, type ProfileRow } from './mappers';

const JOBS_LIMIT = 3000;
// D1 allows 100 bound parameters per statement; one is taken by the timestamp.
const IDS_PER_STATEMENT = 99;
const UPSERT_ROWS_PER_STATEMENT = 100;
const DAY_MS = 86_400_000;
const PURGE_AFTER_DAYS = 30;
const STALE_AFTER_DAYS = 3;
const LIST_WITHIN_DAYS = 7;

const daysBefore = (now: Date, days: number) => new Date(now.getTime() - days * DAY_MS).toISOString();

const JOB_COLUMNS =
  'id, source, company_slug, company, title, url, location, country, work_mode, level, term, tags, posted_at, first_seen_at, last_seen_at';

export interface JobFilters {
  level?: JobLevel;
  country?: string;
}

export async function listJobs(
  db: D1Database,
  userId: string,
  filters: JobFilters,
  now: Date,
): Promise<JobsResponse> {
  // Prune should already have caught these; this is a second line of defence if it stops running.
  const where = ['j.active = 1', 'j.last_seen_at >= ?'];
  const values: unknown[] = [daysBefore(now, LIST_WITHIN_DAYS)];
  if (filters.level) {
    where.push('j.level = ?');
    values.push(filters.level);
  }
  if (filters.country) {
    where.push('j.country = ?');
    values.push(filters.country);
  }
  where.push('NOT EXISTS (SELECT 1 FROM job_dismissals d WHERE d.user_id = ? AND d.job_id = j.id)');
  values.push(userId);

  const [jobs, refreshed] = await db.batch([
    db
      .prepare(
        `SELECT ${JOB_COLUMNS} FROM jobs j
          WHERE ${where.join(' AND ')}
          ORDER BY j.posted_at IS NULL, j.posted_at DESC, j.id
          LIMIT ${JOBS_LIMIT}`,
      )
      .bind(...values),
    db.prepare('SELECT MAX(last_synced_at) AS refreshed_at FROM job_sources'),
  ]);

  return {
    jobs: (jobs.results as JobRow[]).map(toJob),
    refreshedAt: (refreshed.results[0] as { refreshed_at: string | null } | undefined)?.refreshed_at ?? null,
  };
}

// Returns false when the job does not exist.
export async function dismissJob(db: D1Database, userId: string, jobId: string, now: Date): Promise<boolean> {
  const [found] = await db.batch([
    db.prepare('SELECT 1 AS found FROM jobs WHERE id = ?').bind(jobId),
    db
      .prepare(
        `INSERT OR IGNORE INTO job_dismissals (user_id, job_id, at)
         SELECT ?, ?, ? WHERE EXISTS (SELECT 1 FROM jobs WHERE id = ?)`,
      )
      .bind(userId, jobId, now.toISOString(), jobId),
  ]);
  return found.results.length > 0;
}

export async function undismissJob(db: D1Database, userId: string, jobId: string): Promise<void> {
  await db.prepare('DELETE FROM job_dismissals WHERE user_id = ? AND job_id = ?').bind(userId, jobId).run();
}

export async function getProfile(db: D1Database, userId: string): Promise<Profile | null> {
  const row = await db
    .prepare('SELECT data, updated_at FROM profiles WHERE user_id = ?')
    .bind(userId)
    .first<ProfileRow>();
  return row ? toProfile(row) : null;
}

function uniqueBy<T>(items: T[], key: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const k = key(item);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export async function saveProfile(
  db: D1Database,
  userId: string,
  input: UpdateProfileInput,
  now: Date,
): Promise<Profile> {
  const data = {
    skills: uniqueBy(input.skills.map(normalizeSkill), (s) => s.toLowerCase()),
    levels: uniqueBy(input.levels, (l) => l),
    terms: uniqueBy(input.terms, (t) => t),
    locations: uniqueBy(input.locations, (l) => l.toLowerCase()),
    remoteOk: input.remoteOk,
  };
  const updatedAt = now.toISOString();
  await db
    .prepare(
      `INSERT INTO profiles (user_id, data, updated_at) VALUES (?, ?, ?)
       ON CONFLICT (user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
    )
    .bind(userId, JSON.stringify(data), updatedAt)
    .run();
  return { ...data, updatedAt };
}

export async function deleteProfile(db: D1Database, userId: string): Promise<void> {
  await db.prepare('DELETE FROM profiles WHERE user_id = ?').bind(userId).run();
}

interface PreparedJob {
  id: string;
  title: string;
  url: string;
  location: string | null;
  country: string | null;
  workMode: string | null;
  level: string;
  term: string | null;
  tags: string;
  postedAt: string | null;
  hash: string;
}

const encoder = new TextEncoder();

async function contentHash(company: string, job: IngestJob, tags: string): Promise<string> {
  const canonical = JSON.stringify([
    company,
    job.title,
    job.url,
    job.location,
    job.country,
    job.workMode,
    job.level,
    job.term,
    tags,
    job.postedAt,
  ]);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-1', encoder.encode(canonical)));
  let hex = '';
  for (const byte of digest) hex += byte.toString(16).padStart(2, '0');
  return hex;
}

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size));
  return chunks;
}

export type SyncPayload = SyncCompanyJobsInput & { truncated?: boolean };

export async function syncCompanyJobs(db: D1Database, input: SyncPayload, now: Date): Promise<SyncResult> {
  const { source, companySlug, company } = input;
  const at = now.toISOString();
  const purgeBefore = daysBefore(now, PURGE_AFTER_DAYS);

  const unique = uniqueBy(input.jobs, (job) => job.externalId);
  const prepared: PreparedJob[] = await Promise.all(
    unique.map(async (job) => {
      const tags = JSON.stringify(job.tags);
      return {
        id: `${source}:${companySlug}:${job.externalId}`,
        title: job.title,
        url: job.url,
        location: job.location,
        country: job.country,
        workMode: job.workMode,
        level: job.level,
        term: job.term,
        tags,
        postedAt: job.postedAt,
        hash: await contentHash(company, job, tags),
      };
    }),
  );

  const { results: existingRows } = await db
    .prepare('SELECT id, content_hash, active FROM jobs WHERE company_slug = ? AND source = ?')
    .bind(companySlug, source)
    .all<{ id: string; content_hash: string; active: number }>();
  const existing = new Map(existingRows.map((r) => [r.id, r]));

  const writes: PreparedJob[] = [];
  const seenIds: string[] = [];
  const revivedIds: string[] = [];
  let inserted = 0;
  for (const job of prepared) {
    const row = existing.get(job.id);
    if (!row) {
      inserted++;
      writes.push(job);
    } else if (row.content_hash !== job.hash) {
      writes.push(job);
    } else if (row.active) {
      seenIds.push(job.id);
    } else {
      revivedIds.push(job.id);
    }
  }

  const statements: D1PreparedStatement[] = [];

  for (const rows of chunk(writes, UPSERT_ROWS_PER_STATEMENT)) {
    statements.push(
      db
        .prepare(
          `INSERT INTO jobs (id, source, company_slug, company, title, url, location, country, work_mode, level, term,
                             tags, posted_at, content_hash, active, first_seen_at, last_seen_at)
           SELECT json_extract(value, '$.id'), ?1, ?2, ?3,
                  json_extract(value, '$.title'), json_extract(value, '$.url'),
                  json_extract(value, '$.location'), json_extract(value, '$.country'),
                  json_extract(value, '$.workMode'), json_extract(value, '$.level'),
                  json_extract(value, '$.term'), json_extract(value, '$.tags'),
                  json_extract(value, '$.postedAt'), json_extract(value, '$.hash'),
                  1, ?4, ?4
             FROM json_each(?5) WHERE true
           ON CONFLICT (id) DO UPDATE SET
             company = excluded.company, title = excluded.title, url = excluded.url,
             location = excluded.location, country = excluded.country, work_mode = excluded.work_mode,
             level = excluded.level, term = excluded.term, tags = excluded.tags, posted_at = excluded.posted_at,
             content_hash = excluded.content_hash, active = 1, last_seen_at = excluded.last_seen_at`,
        )
        .bind(source, companySlug, company, at, JSON.stringify(rows)),
    );
  }

  const touch = (ids: string[], set: string) => {
    for (const group of chunk(ids, IDS_PER_STATEMENT)) {
      statements.push(
        db.prepare(`UPDATE jobs SET ${set} WHERE id IN (${group.map(() => '?').join(', ')})`).bind(at, ...group),
      );
    }
  };
  touch(seenIds, 'last_seen_at = ?');
  touch(revivedIds, 'last_seen_at = ?, active = 1');

  // A truncated payload is missing jobs that still exist, so nothing can be inferred from absence.
  const deactivateIndex = input.truncated ? -1 : statements.length;
  if (!input.truncated) {
    statements.push(
      db
        .prepare(
          `UPDATE jobs SET active = 0
            WHERE company_slug = ? AND source = ? AND active = 1
              AND id NOT IN (SELECT value FROM json_each(?))`,
        )
        .bind(companySlug, source, JSON.stringify(prepared.map((job) => job.id))),
      db
        .prepare('DELETE FROM jobs WHERE company_slug = ? AND source = ? AND active = 0 AND last_seen_at < ?')
        .bind(companySlug, source, purgeBefore),
    );
  }
  statements.push(
    db
      .prepare(
        `INSERT INTO job_sources (source, slug, company, last_synced_at, job_count, last_error)
         VALUES (?, ?, ?, ?, ?, NULL)
         ON CONFLICT (source, slug) DO UPDATE SET
           company = excluded.company, last_synced_at = excluded.last_synced_at,
           job_count = excluded.job_count, last_error = NULL`,
      )
      .bind(source, companySlug, company, at, prepared.length),
  );

  const results = await db.batch(statements);

  return {
    inserted,
    updated: writes.length - inserted,
    unchanged: seenIds.length + revivedIds.length,
    deactivated: deactivateIndex < 0 ? 0 : (results[deactivateIndex].meta.changes ?? 0),
  };
}

export async function pruneJobs(db: D1Database, now: Date): Promise<{ deactivated: number; purged: number }> {
  const [deactivated, purged] = await db.batch([
    db.prepare('UPDATE jobs SET active = 0 WHERE active = 1 AND last_seen_at < ?').bind(daysBefore(now, STALE_AFTER_DAYS)),
    db.prepare('DELETE FROM jobs WHERE active = 0 AND last_seen_at < ?').bind(daysBefore(now, PURGE_AFTER_DAYS)),
  ]);
  return { deactivated: deactivated.meta.changes ?? 0, purged: purged.meta.changes ?? 0 };
}

export interface SourceError {
  source: string;
  companySlug: string;
  company: string;
  error: string;
}

export async function recordSourceError(db: D1Database, input: SourceError): Promise<void> {
  await db
    .prepare(
      `INSERT INTO job_sources (source, slug, company, last_synced_at, job_count, last_error)
       VALUES (?, ?, ?, NULL, 0, ?)
       ON CONFLICT (source, slug) DO UPDATE SET company = excluded.company, last_error = excluded.last_error`,
    )
    .bind(input.source, input.companySlug, input.company, input.error)
    .run();
}
