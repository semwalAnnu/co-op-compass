import {
  ErrorBodySchema,
  type Application,
  type ExtractResult,
  type RebalanceApplicationsInput,
  type StatusEvent,
} from "@/shared/contract";
import { env } from "../../../env.mjs";
import { ApiError, type ApplicationsRepo } from "./types";

export type GetToken = (options?: { skipCache?: boolean }) => Promise<string | null>;

const DEV_API_URL = "http://localhost:8787";

export function apiBaseUrl(): string {
  const configured = env.NEXT_PUBLIC_API_URL;
  if (configured) return configured.replace(/\/$/, "");
  if (process.env.NODE_ENV === "development") return DEV_API_URL;
  throw new Error("NEXT_PUBLIC_API_URL is not set. Add it to the environment and rebuild.");
}

export function createApiRepo(getToken: GetToken, baseUrl?: string): ApplicationsRepo {
  let resolvedBase = baseUrl;
  const base = () => (resolvedBase ??= apiBaseUrl());

  async function send(path: string, init: RequestInit, token: string): Promise<Response> {
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${token}`);
    if (init.body) headers.set("Content-Type", "application/json");
    try {
      return await fetch(`${base()}${path}`, { ...init, headers });
    } catch {
      throw new ApiError({ code: "NETWORK", message: "Network request failed", status: 0 });
    }
  }

  async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const token = await getToken();
    if (!token) throw new ApiError({ code: "UNAUTHORIZED", message: "Not signed in", status: 401 });

    let res = await send(path, init, token);
    if (res.status === 401) {
      const fresh = await getToken({ skipCache: true });
      if (fresh) res = await send(path, init, fresh);
    }

    if (res.status === 204) return undefined as T;

    const text = await res.text();
    let body: unknown = null;
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        body = null;
      }
    }

    if (!res.ok) {
      const parsed = ErrorBodySchema.safeParse(body);
      const retry = Number(res.headers.get("Retry-After"));
      throw new ApiError({
        code: parsed.success ? parsed.data.error.code : res.status === 401 ? "UNAUTHORIZED" : "INTERNAL",
        message: parsed.success ? parsed.data.error.message : `Request failed (${res.status})`,
        details: parsed.success ? parsed.data.error.details : undefined,
        status: res.status,
        retryAfter: Number.isFinite(retry) && retry > 0 ? retry : undefined,
      });
    }
    return body as T;
  }

  const json = (data: unknown) => JSON.stringify(data);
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
