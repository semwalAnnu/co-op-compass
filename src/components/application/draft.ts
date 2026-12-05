import {
  CreateApplicationSchema,
  type Application,
  type CreateApplicationInput,
  type Status,
  type WorkMode,
} from "@/shared/contract";

export type Draft = {
  company: string;
  role: string;
  url: string;
  location: string;
  workMode: WorkMode | "";
  deadline: string;
  salary: string;
  notes: string;
  companyLogo: string;
  status: Status;
};

export const EMPTY_DRAFT: Draft = {
  company: "",
  role: "",
  url: "",
  location: "",
  workMode: "",
  deadline: "",
  salary: "",
  notes: "",
  companyLogo: "",
  status: "SAVED",
};

export function draftFromApplication(app: Application): Draft {
  return {
    company: app.company,
    role: app.role,
    url: app.url ?? "",
    location: app.location ?? "",
    workMode: app.workMode ?? "",
    deadline: app.deadline ?? "",
    salary: app.salary ?? "",
    notes: app.notes ?? "",
    companyLogo: app.companyLogo ?? "",
    status: app.status,
  };
}

const orNull = (v: string) => (v.trim() === "" ? null : v.trim());

export function draftToInput(d: Draft): CreateApplicationInput {
  return {
    company: d.company.trim(),
    role: d.role.trim(),
    url: orNull(d.url),
    location: orNull(d.location),
    workMode: d.workMode === "" ? null : d.workMode,
    deadline: orNull(d.deadline),
    salary: orNull(d.salary),
    notes: d.notes.trim() === "" ? null : d.notes,
    companyLogo: orNull(d.companyLogo),
    status: d.status,
  };
}

export type DraftErrors = Partial<Record<keyof Draft, string>>;

const FRIENDLY: Partial<Record<keyof Draft, string>> = {
  url: "Use a full link starting with http:// or https://",
  companyLogo: "Logo must be an http:// or https:// link",
  deadline: "Pick a valid date",
};

export function validateDraft(d: Draft): DraftErrors {
  const errors: DraftErrors = {};
  const result = CreateApplicationSchema.safeParse(draftToInput(d));
  if (result.success) return errors;
  for (const issue of result.error.issues) {
    const field = issue.path[0] as keyof Draft | undefined;
    if (!field || errors[field]) continue;
    if (field === "company" && !d.company.trim()) errors.company = "Add the company name";
    else if (field === "role" && !d.role.trim()) errors.role = "Add the role title";
    else errors[field] = FRIENDLY[field] ?? issue.message;
  }
  return errors;
}

export function normalizeUrl(raw: string): string {
  const v = raw.trim();
  if (!v) return v;
  return /^https?:\/\//i.test(v) ? v : `https://${v}`;
}
