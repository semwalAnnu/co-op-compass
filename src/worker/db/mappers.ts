import type {
  Application,
  Job,
  JobLevel,
  JobSource,
  Profile,
  Status,
  StatusEvent,
  Term,
  WorkMode,
} from '../../shared/contract';

export interface ApplicationRow {
  id: string;
  user_id: string;
  company: string;
  role: string;
  url: string | null;
  location: string | null;
  work_mode: WorkMode | null;
  status: Status;
  position: number;
  deadline: string | null;
  applied_at: string | null;
  salary: string | null;
  notes: string | null;
  company_logo: string | null;
  created_at: string;
  updated_at: string;
  status_changed_at: string;
}

export interface StatusEventRow {
  id: string;
  application_id: string;
  user_id: string;
  from_status: Status | null;
  to_status: Status;
  at: string;
}

export const toApplication = (row: ApplicationRow): Application => ({
  id: row.id,
  company: row.company,
  role: row.role,
  url: row.url,
  location: row.location,
  workMode: row.work_mode,
  status: row.status,
  position: row.position,
  deadline: row.deadline,
  appliedAt: row.applied_at,
  salary: row.salary,
  notes: row.notes,
  companyLogo: row.company_logo,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  statusChangedAt: row.status_changed_at,
});

export const toStatusEvent = (row: StatusEventRow): StatusEvent => ({
  id: row.id,
  applicationId: row.application_id,
  fromStatus: row.from_status,
  toStatus: row.to_status,
  at: row.at,
});

// Editable fields, camelCase input key -> column name.
export const EDITABLE_COLUMNS = {
  company: 'company',
  role: 'role',
  url: 'url',
  location: 'location',
  workMode: 'work_mode',
  deadline: 'deadline',
  salary: 'salary',
  notes: 'notes',
  companyLogo: 'company_logo',
} as const;

export interface JobRow {
  id: string;
  source: JobSource;
  company_slug: string;
  company: string;
  title: string;
  url: string;
  location: string | null;
  country: string | null;
  work_mode: WorkMode | null;
  level: JobLevel;
  term: Term | null;
  tags: string;
  posted_at: string | null;
  first_seen_at: string;
  last_seen_at: string;
}

function parseTags(raw: string): string[] {
  try {
    const tags: unknown = JSON.parse(raw);
    return Array.isArray(tags) ? tags.filter((t): t is string => typeof t === 'string') : [];
  } catch {
    return [];
  }
}

export const toJob = (row: JobRow): Job => ({
  id: row.id,
  source: row.source,
  companySlug: row.company_slug,
  company: row.company,
  title: row.title,
  url: row.url,
  location: row.location,
  country: row.country,
  workMode: row.work_mode,
  level: row.level,
  term: row.term,
  tags: parseTags(row.tags),
  postedAt: row.posted_at,
  firstSeenAt: row.first_seen_at,
  lastSeenAt: row.last_seen_at,
});

export interface ProfileRow {
  data: string;
  updated_at: string;
}

export const toProfile = (row: ProfileRow): Profile => {
  const data = JSON.parse(row.data) as Omit<Profile, 'updatedAt'>;
  return {
    skills: data.skills ?? [],
    levels: data.levels ?? [],
    terms: data.terms ?? [],
    locations: data.locations ?? [],
    remoteOk: data.remoteOk ?? false,
    updatedAt: row.updated_at,
  };
};
