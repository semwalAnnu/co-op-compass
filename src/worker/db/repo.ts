import type { D1Database, D1PreparedStatement } from '@cloudflare/workers-types';
import type { z } from 'zod';
import {
  POSITION_GAP,
  STATUSES,
  type Application,
  type CreateApplicationSchema,
  type MoveApplicationInput,
  type Status,
  type StatusEvent,
  type UpdateApplicationSchema,
} from '../../shared/contract';
import {
  EDITABLE_COLUMNS,
  toApplication,
  toStatusEvent,
  type ApplicationRow,
  type StatusEventRow,
} from './mappers';

export type NewApplication = z.output<typeof CreateApplicationSchema>;
export type ApplicationPatch = z.output<typeof UpdateApplicationSchema>;

const STATUS_ORDER = `CASE status ${STATUSES.map((s, i) => `WHEN '${s}' THEN ${i}`).join(' ')} END`;

export async function listApplications(db: D1Database, userId: string): Promise<Application[]> {
  const { results } = await db
    .prepare(`SELECT * FROM applications WHERE user_id = ? ORDER BY ${STATUS_ORDER}, position`)
    .bind(userId)
    .all<ApplicationRow>();
  return results.map(toApplication);
}

async function findRow(db: D1Database, userId: string, id: string) {
  return db
    .prepare('SELECT * FROM applications WHERE id = ? AND user_id = ?')
    .bind(id, userId)
    .first<ApplicationRow>();
}

export async function getApplication(db: D1Database, userId: string, id: string) {
  const row = await findRow(db, userId, id);
  return row ? toApplication(row) : null;
}

// Guarded so a concurrent delete turns into a no-op rather than a foreign key failure.
function insertEvent(db: D1Database, event: StatusEventRow) {
  return db
    .prepare(
      `INSERT INTO status_events (id, application_id, user_id, from_status, to_status, at)
       SELECT ?, ?, ?, ?, ?, ?
        WHERE EXISTS (SELECT 1 FROM applications WHERE id = ? AND user_id = ?)`,
    )
    .bind(
      event.id,
      event.application_id,
      event.user_id,
      event.from_status,
      event.to_status,
      event.at,
      event.application_id,
      event.user_id,
    );
}

export async function createApplications(
  db: D1Database,
  userId: string,
  inputs: NewApplication[],
  now: Date,
): Promise<Application[]> {
  const { results: maxes } = await db
    .prepare('SELECT status, MAX(position) AS max FROM applications WHERE user_id = ? GROUP BY status')
    .bind(userId)
    .all<{ status: Status; max: number }>();
  const lastPosition = new Map(maxes.map((m) => [m.status, m.max]));

  const at = now.toISOString();
  const rows: ApplicationRow[] = inputs.map((input) => {
    const position = (lastPosition.get(input.status) ?? 0) + POSITION_GAP;
    lastPosition.set(input.status, position);
    return {
      id: crypto.randomUUID(),
      user_id: userId,
      company: input.company,
      role: input.role,
      url: input.url ?? null,
      location: input.location ?? null,
      work_mode: input.workMode ?? null,
      status: input.status,
      position,
      deadline: input.deadline ?? null,
      applied_at: input.status === 'APPLIED' ? at : null,
      salary: input.salary ?? null,
      notes: input.notes ?? null,
      company_logo: input.companyLogo ?? null,
      created_at: at,
      updated_at: at,
      status_changed_at: at,
    };
  });

  const statements = rows.flatMap((row) => {
    const columns = Object.keys(row);
    const insert = db
      .prepare(`INSERT INTO applications (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`)
      .bind(...Object.values(row));
    const event = insertEvent(db, {
      id: crypto.randomUUID(),
      application_id: row.id,
      user_id: userId,
      from_status: null,
      to_status: row.status,
      at,
    });
    return [insert, event];
  });
  await db.batch(statements);

  return rows.map(toApplication);
}

export async function updateApplication(
  db: D1Database,
  userId: string,
  id: string,
  patch: ApplicationPatch,
  now: Date,
): Promise<Application | null> {
  const assignments: string[] = [];
  const values: unknown[] = [];
  for (const [key, column] of Object.entries(EDITABLE_COLUMNS)) {
    const value = patch[key as keyof ApplicationPatch];
    if (value === undefined) continue;
    assignments.push(`${column} = ?`);
    values.push(value);
  }
  assignments.push('updated_at = ?');
  values.push(now.toISOString());

  const row = await db
    .prepare(`UPDATE applications SET ${assignments.join(', ')} WHERE id = ? AND user_id = ? RETURNING *`)
    .bind(...values, id, userId)
    .first<ApplicationRow>();
  return row ? toApplication(row) : null;
}

export async function moveApplication(
  db: D1Database,
  userId: string,
  id: string,
  move: MoveApplicationInput,
  now: Date,
): Promise<Application | null> {
  const current = await findRow(db, userId, id);
  if (!current) return null;

  const collision = await db
    .prepare('SELECT 1 FROM applications WHERE user_id = ? AND status = ? AND position = ? AND id != ? LIMIT 1')
    .bind(userId, move.status, move.position, id)
    .first();

  const at = now.toISOString();
  const statusChanged = current.status !== move.status;

  const update = db
    .prepare(
      `UPDATE applications
          SET status = ?,
              position = ?,
              updated_at = ?,
              status_changed_at = ?,
              applied_at = ?
        WHERE id = ? AND user_id = ?
        RETURNING *`,
    )
    .bind(
      move.status,
      move.position,
      at,
      statusChanged ? at : current.status_changed_at,
      move.status === 'APPLIED' ? (current.applied_at ?? at) : current.applied_at,
      id,
      userId,
    );

  const statements: D1PreparedStatement[] = [update];
  if (statusChanged) {
    statements.push(
      insertEvent(db, {
        id: crypto.randomUUID(),
        application_id: id,
        user_id: userId,
        from_status: current.status,
        to_status: move.status,
        at,
      }),
    );
  }

  const [result] = await db.batch<ApplicationRow>(statements);
  const row = result.results[0];
  if (!row) return null;
  if (!collision) return toApplication(row);

  // Float precision ran out between neighbours; renumber with the moved card ahead of the one it hit.
  const column = await rebalanceColumn(db, userId, move.status, id);
  return column.find((app) => app.id === id) ?? null;
}

export async function rebalanceColumn(
  db: D1Database,
  userId: string,
  status: Status,
  aheadOnTie = '',
): Promise<Application[]> {
  const { results } = await db
    .prepare(
      `SELECT id FROM applications
        WHERE user_id = ? AND status = ?
        ORDER BY position, CASE WHEN id = ? THEN 0 ELSE 1 END, created_at, id`,
    )
    .bind(userId, status, aheadOnTie)
    .all<{ id: string }>();
  if (results.length === 0) return [];

  const updated = await db.batch<ApplicationRow>(
    results.map(({ id }, i) =>
      db
        .prepare('UPDATE applications SET position = ? WHERE id = ? AND user_id = ? RETURNING *')
        .bind((i + 1) * POSITION_GAP, id, userId),
    ),
  );
  return updated.flatMap((r) => r.results).map(toApplication);
}

export async function deleteApplication(db: D1Database, userId: string, id: string): Promise<boolean> {
  const [, removed] = await db.batch([
    db.prepare('DELETE FROM status_events WHERE application_id = ? AND user_id = ?').bind(id, userId),
    db.prepare('DELETE FROM applications WHERE id = ? AND user_id = ?').bind(id, userId),
  ]);
  return removed.meta.changes > 0;
}

export async function listApplicationEvents(db: D1Database, userId: string, applicationId: string) {
  const { results } = await db
    .prepare('SELECT * FROM status_events WHERE application_id = ? AND user_id = ? ORDER BY at, rowid')
    .bind(applicationId, userId)
    .all<StatusEventRow>();
  return results.map(toStatusEvent);
}

const EVENTS_LIMIT = 5000;

export async function listEvents(db: D1Database, userId: string, since?: string): Promise<StatusEvent[]> {
  // Take the newest rows, then hand them back oldest first.
  const { results } = await db
    .prepare(
      `SELECT * FROM (
         SELECT *, rowid AS seq FROM status_events
          WHERE user_id = ? AND at >= ?
          ORDER BY at DESC, rowid DESC
          LIMIT ${EVENTS_LIMIT}
       ) ORDER BY at, seq`,
    )
    .bind(userId, since ?? '')
    .all<StatusEventRow>();
  return results.map(toStatusEvent);
}
