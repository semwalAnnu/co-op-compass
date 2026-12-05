import type { JobLevel, JobsResponse, Profile, UpdateProfileInput } from "@/shared/contract";

export type JobCountry = "CA" | "US";

export type JobFilters = { level?: JobLevel; country?: JobCountry };

export interface DiscoverRepo {
  readonly id: "live" | "demo";
  listJobs(filters?: JobFilters): Promise<JobsResponse>;
  dismiss(id: string): Promise<void>;
  undismiss(id: string): Promise<void>;
  getProfile(): Promise<Profile | null>;
  saveProfile(input: UpdateProfileInput): Promise<Profile>;
  deleteProfile(): Promise<void>;
}
