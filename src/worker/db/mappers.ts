import type { Application, Status, StatusEvent, WorkMode } from '../../shared/contract';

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
