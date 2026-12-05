import type { Job, JobLevel, Profile, Term, WorkMode } from "./contract";

const SEASONS = ["WINTER", "SPRING", "SUMMER", "FALL"] as const;

// Titles that mention students or interns but are staff roles aimed at them.
const STAFF_ROLE = /\b(recruit(er|ing|ment)|talent acquisition|university relations|campus relations|director|head of|coordinator|advisor|success)\b/;
const SENIOR_ROLE = /\b(manager|lead|principal|senior|staff)\b/;

export function detectLevel(title: string, employmentType?: string | null): JobLevel | null {
  const t = ` ${title.toLowerCase()} `;
  if (STAFF_ROLE.test(t)) return null;
  if (/\bco-?op\b|\bcooperative education\b|\bwork term\b/.test(t)) return "COOP";
  if (/\bintern(ship)?s?\b|\bpeys\b/.test(t)) return "INTERNSHIP";
  if (SENIOR_ROLE.test(t)) return null;
  if (/\bstudent\b|\bplacement\b/.test(t)) return "INTERNSHIP";
  if (/\bnew grad(uate)?\b|\bgraduate (software|engineer|program|developer|analyst)|\bearly career\b|\bentry[- ]level\b|\buniversity grad(uate)?\b/.test(t)) {
    return "NEW_GRAD";
  }
  if (employmentType && /intern/i.test(employmentType)) return "INTERNSHIP";
  return null;
}

// Accepts "Summer 2027" or "Fall '26", only for years close to now, so "founded in fall 2019"
// or "summer 40 hours/week" in a description don't turn into terms.
export function parseTerm(text: string, now: Date = new Date()): Term | null {
  const pattern = /\b(winter|spring|summer|fall|autumn)\s*(?:term\s*)?[-,/]?\s*(?:(20\d{2})\b|'(\d{2})\b)/gi;
  const current = now.getFullYear();
  for (const match of text.matchAll(pattern)) {
    const year = Number(match[2] ?? `20${match[3]}`);
    if (year < current - 1 || year > current + 3) continue;
    const season = match[1].toLowerCase() === "autumn" ? "FALL" : match[1].toUpperCase();
    return `${season}_${year}` as Term;
  }
  return null;
}

export function formatTerm(term: Term): string {
  const [season, year] = term.split("_");
  return `${season.charAt(0)}${season.slice(1).toLowerCase()} ${year}`;
}

export function upcomingTerms(from: Date = new Date(), count = 6): Term[] {
  const terms: Term[] = [];
  let year = from.getFullYear();
  let index = Math.floor(from.getMonth() / 3);
  for (let i = 0; i < count; i++) {
    index += 1;
    if (index > 3) {
      index = 0;
      year += 1;
    }
    terms.push(`${SEASONS[index]}_${year}` as Term);
  }
  return terms;
}

export function detectWorkMode(text: string | null | undefined): WorkMode | null {
  if (!text) return null;
  if (/\bhybrid\b/i.test(text)) return "HYBRID";
  if (/\bremote\b|\banywhere\b|\bdistributed\b/i.test(text)) return "REMOTE";
  return null;
}

const PROVINCE_CODES = "ON|QC|BC|AB|MB|SK|NS|NB|NL|PE|YT|NT|NU";
const STATE_CODES =
  "AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC";
// Two-letter codes only count right after a comma and at the end of a place ("Waterloo, ON"),
// since on their own they collide with country codes like IN, DE, CO or NL.
const trailingCode = (codes: string) => new RegExp(`,\\s*(?:${codes})\\s*(?:$|[;|/()]|,|\\bor\\b|\\band\\b)`);
const CA_CODE = trailingCode(PROVINCE_CODES);
const US_CODE = trailingCode(STATE_CODES);
const CA_NAMES = /\b(Canada|Ontario|Quebec|Québec|British Columbia|Alberta|Manitoba|Saskatchewan|Nova Scotia|New Brunswick|Newfoundland)\b/i;
const US_NAMES = /\b(United States|USA|U\.S\.A?\.?|US)\b/;
const CA_CITIES = /\b(Toronto|Waterloo|Kitchener|Ottawa|Montreal|Montréal|Vancouver|Calgary|Edmonton|Halifax|Winnipeg|Mississauga|Markham|Burnaby|Victoria|Hamilton|London, ON)\b/i;
const US_CITIES = /\b(New York|San Francisco|Seattle|Boston|Austin|Chicago|Los Angeles|Denver|Atlanta|Palo Alto|Mountain View|Menlo Park|Sunnyvale|San Jose|Redmond|Washington, D\.?C\.?)\b/i;

const ELSEWHERE =
  /\b(India|Bengaluru|Bangalore|Hyderabad|Pune|Mumbai|Delhi|Gurgaon|Gurugram|Chennai|Noida|Germany|Berlin|Munich|Hamburg|Colombia|Bogot[aá]|Medell[ií]n|Indonesia|Jakarta|Netherlands|Amsterdam|Slovakia|Bratislava|United Kingdom|England|Scotland|Ireland|Dublin|France|Paris|Spain|Madrid|Barcelona|Portugal|Lisbon|Brazil|S[aã]o Paulo|Mexico City|Singapore|Japan|Tokyo|Australia|Sydney|Melbourne|Poland|Warsaw|Krak[oó]w|Israel|Tel Aviv|Switzerland|Zurich|Z[uü]rich|Philippines|Manila|Argentina|Buenos Aires|Nigeria|Lagos|Kenya|Nairobi|Romania|Bucharest|Ukraine|Kyiv|Sweden|Stockholm|Denmark|Copenhagen|Italy|Milan|China|Shanghai|Beijing|Hong Kong|Taiwan|Taipei|Korea|Seoul|Vietnam|Egypt|Cairo|UAE|Dubai)(?![a-zà-ÿ])/i;

export function detectCountry(location: string | null | undefined): string | null {
  if (!location) return null;
  if (CA_NAMES.test(location) || CA_CITIES.test(location)) return "CA";
  if (US_NAMES.test(location) || US_CITIES.test(location)) return "US";
  if (ELSEWHERE.test(location)) return null;
  if (CA_CODE.test(location)) return "CA";
  if (US_CODE.test(location)) return "US";
  return null;
}

export interface MatchResult {
  score: number;
  matchedSkills: string[];
  reasons: string[];
}

const WEIGHTS = { skills: 60, level: 15, location: 15, term: 10 } as const;

function normalizePlace(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
}

function locationMatches(job: Pick<Job, "location" | "country">, wanted: string): boolean {
  const target = normalizePlace(wanted);
  if (!target) return false;
  if ((target === "canada" || target === "ca") && job.country === "CA") return true;
  if ((target === "united states" || target === "usa" || target === "us") && job.country === "US") return true;
  return job.location ? normalizePlace(job.location).includes(target) : false;
}

// Scores 0-100. Skills dominate; level, location and term are smaller boosts so a strong
// skill fit in the wrong city still surfaces, just lower.
export function scoreJob(job: Job, profile: Profile): MatchResult {
  const reasons: string[] = [];
  const profileSkills = new Set(profile.skills.map((s) => s.toLowerCase()));
  const matchedSkills = job.tags.filter((tag) => profileSkills.has(tag.toLowerCase()));

  let score = 0;
  if (job.tags.length > 0 && profileSkills.size > 0) {
    const coverage = matchedSkills.length / Math.min(job.tags.length, 8);
    score += WEIGHTS.skills * Math.min(1, coverage);
  } else if (job.tags.length === 0) {
    score += WEIGHTS.skills * 0.25;
  }
  if (matchedSkills.length > 0) reasons.push(matchedSkills.slice(0, 4).join(", "));

  if (profile.levels.length === 0 || profile.levels.includes(job.level)) {
    score += WEIGHTS.level;
  }

  const remoteHit = profile.remoteOk && job.workMode === "REMOTE";
  const placeHit = profile.locations.find((place) => locationMatches(job, place));
  if (profile.locations.length === 0 || placeHit || remoteHit) {
    score += WEIGHTS.location;
    if (placeHit && job.location) reasons.push(job.location);
    else if (remoteHit) reasons.push("Remote");
  }

  if (job.term && profile.terms.includes(job.term)) {
    score += WEIGHTS.term;
    reasons.push(formatTerm(job.term));
  } else if (!job.term) {
    score += WEIGHTS.term * 0.5;
  }

  return { score: Math.round(score), matchedSkills, reasons };
}

export function rankJobs(jobs: Job[], profile: Profile): Array<Job & { match: MatchResult }> {
  return jobs
    .map((job) => ({ ...job, match: scoreJob(job, profile) }))
    .sort((a, b) => b.match.score - a.match.score || (b.postedAt ?? "").localeCompare(a.postedAt ?? ""));
}
