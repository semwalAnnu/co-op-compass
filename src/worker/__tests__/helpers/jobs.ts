import type { IngestJob, SyncCompanyJobsInput } from '../../../shared/contract';

export function ingestJob(externalId: string, overrides: Partial<IngestJob> = {}): IngestJob {
  return {
    externalId,
    title: `Software Engineering Intern ${externalId}`,
    url: `https://boards.example.com/jobs/${externalId}`,
    location: 'Toronto, ON',
    country: 'CA',
    workMode: null,
    level: 'INTERNSHIP',
    term: 'SUMMER_2027',
    tags: ['Python', 'React'],
    postedAt: '2026-11-01T00:00:00.000Z',
    ...overrides,
  };
}

export function payload(jobs: IngestJob[], overrides: Partial<SyncCompanyJobsInput> = {}): SyncCompanyJobsInput {
  return { source: 'GREENHOUSE', companySlug: 'acme', company: 'Acme', jobs, ...overrides };
}
