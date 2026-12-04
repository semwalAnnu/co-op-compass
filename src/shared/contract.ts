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
