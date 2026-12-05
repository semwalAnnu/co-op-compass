-- Migration number: 0001

CREATE TABLE applications (
  id                TEXT PRIMARY KEY,
  user_id           TEXT NOT NULL,
  company           TEXT NOT NULL,
  role              TEXT NOT NULL,
  url               TEXT,
  location          TEXT,
  work_mode         TEXT CHECK (work_mode IN ('ONSITE', 'HYBRID', 'REMOTE')),
  status            TEXT NOT NULL CHECK (status IN ('SAVED', 'APPLIED', 'INTERVIEW', 'OFFER', 'REJECTED')),
  position          REAL NOT NULL,
  deadline          TEXT,
  applied_at        TEXT,
  salary            TEXT,
  notes             TEXT,
  company_logo      TEXT,
  created_at        TEXT NOT NULL,
  updated_at        TEXT NOT NULL,
  status_changed_at TEXT NOT NULL
);

CREATE INDEX idx_applications_user_status_position ON applications (user_id, status, position);
CREATE INDEX idx_applications_user_deadline ON applications (user_id, deadline);

CREATE TABLE status_events (
  id             TEXT PRIMARY KEY,
  application_id TEXT NOT NULL REFERENCES applications (id) ON DELETE CASCADE,
  user_id        TEXT NOT NULL,
  from_status    TEXT,
  to_status      TEXT NOT NULL,
  at             TEXT NOT NULL
);

CREATE INDEX idx_status_events_user_at ON status_events (user_id, at);
CREATE INDEX idx_status_events_application ON status_events (application_id);
