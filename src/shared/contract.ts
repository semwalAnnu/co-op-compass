import { z } from "zod";

export const STATUSES = ["SAVED", "APPLIED", "INTERVIEW", "OFFER", "REJECTED"] as const;
export const StatusSchema = z.enum(STATUSES);
export type Status = z.infer<typeof StatusSchema>;

export const STATUS_LABELS: Record<Status, string> = {
  SAVED: "Saved",
  APPLIED: "Applied",
  INTERVIEW: "Interview",
  OFFER: "Offer",
  REJECTED: "Rejected",
};

export const WORK_MODES = ["ONSITE", "HYBRID", "REMOTE"] as const;
export const WorkModeSchema = z.enum(WORK_MODES);
export type WorkMode = z.infer<typeof WorkModeSchema>;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD");
export const httpUrl = z
  .string()
  .trim()
  .url()
  .max(2048)
  .refine((value) => {
    try {
      const { protocol } = new URL(value);
      return protocol === "http:" || protocol === "https:";
    } catch {
      return false;
    }
  }, "Must be an http(s) URL");

const optionalText = (max: number) => z.string().trim().max(max).nullable().optional();

export const ApplicationSchema = z.object({
  id: z.string(),
  company: z.string(),
  role: z.string(),
  url: z.string().nullable(),
  location: z.string().nullable(),
  workMode: WorkModeSchema.nullable(),
  status: StatusSchema,
  position: z.number(),
  deadline: isoDate.nullable(),
  appliedAt: z.string().nullable(),
  salary: z.string().nullable(),
  notes: z.string().nullable(),
  companyLogo: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  statusChangedAt: z.string(),
});
export type Application = z.infer<typeof ApplicationSchema>;

export const CreateApplicationSchema = z.object({
  company: z.string().trim().min(1).max(120),
  role: z.string().trim().min(1).max(160),
  url: httpUrl.nullable().optional(),
  location: optionalText(120),
  workMode: WorkModeSchema.nullable().optional(),
  status: StatusSchema.default("SAVED"),
  deadline: isoDate.nullable().optional(),
  salary: optionalText(80),
  notes: optionalText(10000),
  companyLogo: httpUrl.nullable().optional(),
});
export type CreateApplicationInput = z.input<typeof CreateApplicationSchema>;

export const UpdateApplicationSchema = CreateApplicationSchema.omit({ status: true })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "No fields to update");
export type UpdateApplicationInput = z.input<typeof UpdateApplicationSchema>;

export const MoveApplicationSchema = z.object({
  status: StatusSchema,
  position: z.number().finite(),
});
export type MoveApplicationInput = z.infer<typeof MoveApplicationSchema>;

export const RebalanceApplicationsSchema = z.object({ status: StatusSchema });
export type RebalanceApplicationsInput = z.infer<typeof RebalanceApplicationsSchema>;

export const BatchCreateSchema = z.object({
  applications: z.array(CreateApplicationSchema).min(1).max(50),
});
export type BatchCreateInput = z.input<typeof BatchCreateSchema>;

export const StatusEventSchema = z.object({
  id: z.string(),
  applicationId: z.string(),
  fromStatus: StatusSchema.nullable(),
  toStatus: StatusSchema,
  at: z.string(),
});
export type StatusEvent = z.infer<typeof StatusEventSchema>;

export const ExtractRequestSchema = z.object({
  urls: z.array(httpUrl).min(1).max(20),
});

export const ExtractResultSchema = z.discriminatedUnion("ok", [
  z.object({
    ok: z.literal(true),
    url: z.string(),
    company: z.string().nullable(),
    role: z.string().nullable(),
    location: z.string().nullable(),
    companyLogo: z.string().nullable(),
  }),
  z.object({ ok: z.literal(false), url: z.string(), error: z.string() }),
]);
export type ExtractResult = z.infer<typeof ExtractResultSchema>;

export const ErrorBodySchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});
export type ErrorBody = z.infer<typeof ErrorBodySchema>;

export const POSITION_GAP = 1024;

export const JOB_LEVELS = ["INTERNSHIP", "COOP", "NEW_GRAD"] as const;
export const JobLevelSchema = z.enum(JOB_LEVELS);
export type JobLevel = z.infer<typeof JobLevelSchema>;

export const JOB_LEVEL_LABELS: Record<JobLevel, string> = {
  INTERNSHIP: "Internship",
  COOP: "Co-op",
  NEW_GRAD: "New grad",
};

export const JOB_SOURCES = ["GREENHOUSE", "LEVER", "ASHBY"] as const;
export const JobSourceSchema = z.enum(JOB_SOURCES);
export type JobSource = z.infer<typeof JobSourceSchema>;

export const TermSchema = z.string().regex(/^(WINTER|SPRING|SUMMER|FALL)_\d{4}$/, "Expected e.g. SUMMER_2027");
export type Term = z.infer<typeof TermSchema>;

export const JobSchema = z.object({
  id: z.string(),
  source: JobSourceSchema,
  companySlug: z.string(),
  company: z.string(),
  title: z.string(),
  url: z.string(),
  location: z.string().nullable(),
  country: z.string().nullable(),
  workMode: WorkModeSchema.nullable(),
  level: JobLevelSchema,
  term: TermSchema.nullable(),
  tags: z.array(z.string()),
  postedAt: z.string().nullable(),
  firstSeenAt: z.string(),
  lastSeenAt: z.string(),
});
export type Job = z.infer<typeof JobSchema>;

export const IngestJobSchema = z.object({
  externalId: z.string().min(1).max(200),
  title: z.string().trim().min(1).max(300),
  url: httpUrl,
  location: z.string().trim().max(300).nullable(),
  country: z.string().trim().max(60).nullable(),
  workMode: WorkModeSchema.nullable(),
  level: JobLevelSchema,
  term: TermSchema.nullable(),
  tags: z.array(z.string().max(60)).max(80),
  postedAt: z.string().nullable(),
});
export type IngestJob = z.infer<typeof IngestJobSchema>;

export const SyncCompanyJobsSchema = z.object({
  source: JobSourceSchema,
  companySlug: z.string().trim().min(1).max(120),
  company: z.string().trim().min(1).max(120),
  jobs: z.array(IngestJobSchema).max(500),
});
export type SyncCompanyJobsInput = z.infer<typeof SyncCompanyJobsSchema>;

export const SyncResultSchema = z.object({
  inserted: z.number(),
  updated: z.number(),
  unchanged: z.number(),
  deactivated: z.number(),
});
export type SyncResult = z.infer<typeof SyncResultSchema>;

export const JobsResponseSchema = z.object({
  jobs: z.array(JobSchema),
  refreshedAt: z.string().nullable(),
});
export type JobsResponse = z.infer<typeof JobsResponseSchema>;

export const ProfileSchema = z.object({
  skills: z.array(z.string().trim().min(1).max(60)).max(100),
  levels: z.array(JobLevelSchema).max(3),
  terms: z.array(TermSchema).max(8),
  locations: z.array(z.string().trim().min(1).max(80)).max(10),
  remoteOk: z.boolean(),
  updatedAt: z.string(),
});
export type Profile = z.infer<typeof ProfileSchema>;

export const UpdateProfileSchema = ProfileSchema.omit({ updatedAt: true });
export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;
