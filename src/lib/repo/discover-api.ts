import type { JobsResponse, Profile } from "@/shared/contract";
import { createRequest, json, type GetToken } from "./http";
import type { DiscoverRepo, JobFilters } from "./discover-types";

export function jobsPath(filters: JobFilters = {}): string {
  const params = new URLSearchParams();
  if (filters.level) params.set("level", filters.level);
  if (filters.country) params.set("country", filters.country);
  const qs = params.toString();
  return qs ? `/v1/jobs?${qs}` : "/v1/jobs";
}

export function createApiDiscoverRepo(getToken: GetToken, baseUrl?: string): DiscoverRepo {
  const request = createRequest(getToken, baseUrl);
  const dismissPath = (id: string) => `/v1/jobs/${encodeURIComponent(id)}/dismiss`;

  return {
    id: "live",
    listJobs: (filters) => request<JobsResponse>(jobsPath(filters)),
    dismiss: (id) => request<void>(dismissPath(id), { method: "POST" }),
    undismiss: (id) => request<void>(dismissPath(id), { method: "DELETE" }),
    getProfile: async () => (await request<Profile | null>("/v1/profile")) ?? null,
    saveProfile: (input) => request<Profile>("/v1/profile", { method: "PUT", body: json(input) }),
    deleteProfile: () => request<void>("/v1/profile", { method: "DELETE" }),
  };
}
