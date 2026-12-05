import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { detectLevel } from '../../src/shared/matching';
import { FETCHERS, HttpError } from './fetchers';
import { mapPool } from './pipeline';
import type { Company } from './types';

type Status = 'LIVE' | 'EMPTY' | 'DEAD' | 'ERROR';

interface Check {
  company: Company;
  status: Status;
  total: number;
  student: number;
  detail?: string;
}

async function check(company: Company): Promise<Check> {
  try {
    const postings = await FETCHERS[company.source](company.slug, { light: true });
    const student = postings.filter((p) => detectLevel(p.title, p.employmentType)).length;
    return { company, status: postings.length ? 'LIVE' : 'EMPTY', total: postings.length, student };
  } catch (err) {
    if (err instanceof HttpError && err.status === 404) return { company, status: 'DEAD', total: 0, student: 0 };
    const detail = err instanceof HttpError ? `HTTP ${err.status}` : err instanceof Error ? err.message : String(err);
    return { company, status: 'ERROR', total: 0, student: 0, detail };
  }
}

async function main() {
  const fileArg = process.argv.find((a) => a.startsWith('--file='));
  const file = fileArg ? resolve(fileArg.slice('--file='.length)) : resolve(__dirname, '../../data/companies.json');
  const companies = JSON.parse(readFileSync(file, 'utf8')) as Company[];

  const checks = await mapPool(companies, 8, check);
  const width = Math.max(...companies.map((c) => `${c.source}:${c.slug}`.length));
  for (const c of checks) {
    const key = `${c.company.source}:${c.company.slug}`.padEnd(width);
    const counts = c.status === 'LIVE' ? `${c.total} jobs, ${c.student} intern/co-op/new grad` : (c.detail ?? '');
    console.log(`${c.status.padEnd(5)}  ${key}  ${counts}`);
  }

  const bad = checks.filter((c) => c.status === 'DEAD' || c.status === 'EMPTY');
  const errors = checks.filter((c) => c.status === 'ERROR');
  console.log(`\n${checks.length} boards: ${checks.length - bad.length - errors.length} live, ${bad.length} dead or empty, ${errors.length} errors`);
  if (bad.length) console.log(`Dead or empty: ${bad.map((c) => c.company.slug).join(', ')}`);
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(checks.map((c) => ({ ...c.company, status: c.status, total: c.total, student: c.student }))));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
