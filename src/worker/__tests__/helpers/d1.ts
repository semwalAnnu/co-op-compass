import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { D1Database } from '@cloudflare/workers-types';

type Value = null | number | string;

const MIGRATION = resolve(__dirname, '../../../../migrations/0001_init.sql');

const returnsRows = (sql: string) => /^\s*select\b|\breturning\b/i.test(sql);

class ShimStatement {
  constructor(
    private readonly db: DatabaseSync,
    readonly sql: string,
    private readonly params: Value[] = [],
  ) {}

  bind(...values: unknown[]) {
    const params = values.map((v, i) => {
      if (v === undefined) throw new Error(`D1_TYPE_ERROR: undefined bound at index ${i}`);
      if (typeof v === 'boolean') return v ? 1 : 0;
      return v as Value;
    });
    return new ShimStatement(this.db, this.sql, params);
  }

  execute() {
    const stmt = this.db.prepare(this.sql);
    if (returnsRows(this.sql)) {
      const results = stmt.all(...this.params);
      return { success: true, results, meta: { changes: results.length } };
    }
    const info = stmt.run(...this.params);
    return { success: true, results: [], meta: { changes: Number(info.changes) } };
  }

  async first(column?: string) {
    const row = this.execute().results[0];
    if (!row) return null;
    return column ? row[column] : row;
  }

  async all() {
    return this.execute();
  }

  async run() {
    return this.execute();
  }
}

export function createD1(): { db: D1Database; raw: DatabaseSync } {
  const raw = new DatabaseSync(':memory:');
  raw.exec('PRAGMA foreign_keys = ON;');
  raw.exec(readFileSync(MIGRATION, 'utf8'));

  const db = {
    prepare: (sql: string) => new ShimStatement(raw, sql),
    batch: async (statements: ShimStatement[]) => {
      raw.exec('BEGIN');
      try {
        const results = statements.map((s) => s.execute());
        raw.exec('COMMIT');
        return results;
      } catch (err) {
        raw.exec('ROLLBACK');
        throw err;
      }
    },
    exec: async (sql: string) => {
      raw.exec(sql);
      return { count: 0, duration: 0 };
    },
  };

  return { db: db as unknown as D1Database, raw };
}
