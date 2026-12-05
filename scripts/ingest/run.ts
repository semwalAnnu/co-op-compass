import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runIngest, type Company } from './pipeline';

const companies = JSON.parse(readFileSync(resolve(__dirname, '../../data/companies.json'), 'utf8')) as Company[];

runIngest(process.argv.slice(2), {
  fetch,
  env: process.env,
  companies,
  log: (line) => console.log(line),
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
}).then(
  (code) => process.exit(code),
  (err) => {
    console.error(err);
    process.exit(1);
  },
);
