-- Migration number: 0002

CREATE TABLE jobs (
  id            TEXT PRIMARY KEY,
  source        TEXT NOT NULL CHECK (source IN ('GREENHOUSE', 'LEVER', 'ASHBY')),
  company_slug  TEXT NOT NULL,
  company       TEXT NOT NULL,
  title         TEXT NOT NULL,
  url           TEXT NOT NULL,
  location      TEXT,
  country       TEXT,
  work_mode     TEXT CHECK (work_mode IN ('ONSITE', 'HYBRID', 'REMOTE')),
  level         TEXT NOT NULL CHECK (level IN ('INTERNSHIP', 'COOP', 'NEW_GRAD')),
  term          TEXT,
  tags          TEXT NOT NULL DEFAULT '[]',
  posted_at     TEXT,
  content_hash  TEXT NOT NULL,
  active        INTEGER NOT NULL DEFAULT 1,
  first_seen_at TEXT NOT NULL,
  last_seen_at  TEXT NOT NULL
);

CREATE INDEX idx_jobs_active_level ON jobs (active, level);
CREATE INDEX idx_jobs_company ON jobs (company_slug, source);

CREATE TABLE job_sources (
  source         TEXT NOT NULL,
  slug           TEXT NOT NULL,
  company        TEXT NOT NULL,
  last_synced_at TEXT,
  job_count      INTEGER NOT NULL DEFAULT 0,
  last_error     TEXT,
  PRIMARY KEY (source, slug)
);

CREATE TABLE profiles (
  user_id    TEXT PRIMARY KEY,
  data       TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE job_dismissals (
  user_id TEXT NOT NULL,
  job_id  TEXT NOT NULL REFERENCES jobs (id) ON DELETE CASCADE,
  at      TEXT NOT NULL,
  PRIMARY KEY (user_id, job_id)
);

CREATE INDEX idx_job_dismissals_job ON job_dismissals (job_id);
