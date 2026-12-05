import type { Application, ExtractResult, RebalanceApplicationsInput, StatusEvent } from "@/shared/contract";
import { createRequest, json, type GetToken } from "./http";
import type { ApplicationsRepo } from "./types";

export { apiBaseUrl, type GetToken } from "./http";

export function createApiRepo(getToken: GetToken, baseUrl?: string): ApplicationsRepo {
  const request = createRequest(getToken, baseUrl);
  const one = (id: string) => `/v1/applications/${encodeURIComponent(id)}`;

  return {
    id: "live",
    list: () => request<Application[]>("/v1/applications"),
    get: (id) => request<Application>(one(id)),
    create: (input) => request<Application>("/v1/applications", { method: "POST", body: json(input) }),
    createBatch: (input) => request<Application[]>("/v1/applications/batch", { method: "POST", body: json(input) }),
    update: (id, input) => request<Application>(one(id), { method: "PATCH", body: json(input) }),
    move: (id, input) => request<Application>(`${one(id)}/move`, { method: "POST", body: json(input) }),
    rebalance: (status) => {
      const body: RebalanceApplicationsInput = { status };
      return request<Application[]>("/v1/applications/rebalance", { method: "POST", body: json(body) });
    },
    remove: (id) => request<void>(one(id), { method: "DELETE" }),
    events: (id) => request<StatusEvent[]>(`${one(id)}/events`),
    allEvents: (since) => request<StatusEvent[]>(`/v1/events${since ? `?since=${encodeURIComponent(since)}` : ""}`),
    extract: (urls) => request<ExtractResult[]>("/v1/extract", { method: "POST", body: json({ urls }) }),
  };
}
