import { ErrorBodySchema } from "@/shared/contract";
import { env } from "../../../env.mjs";
import { ApiError } from "./types";

export type GetToken = (options?: { skipCache?: boolean }) => Promise<string | null>;

export type Request = <T>(path: string, init?: RequestInit) => Promise<T>;

const DEV_API_URL = "http://localhost:8787";

export function apiBaseUrl(): string {
  const configured = env.NEXT_PUBLIC_API_URL;
  if (configured) return configured.replace(/\/$/, "");
  if (process.env.NODE_ENV === "development") return DEV_API_URL;
  throw new Error("NEXT_PUBLIC_API_URL is not set. Add it to the environment and rebuild.");
}

export const json = (data: unknown) => JSON.stringify(data);

// Authenticated JSON requests against the worker. Retries once with a fresh token on 401.
export function createRequest(getToken: GetToken, baseUrl?: string): Request {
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

  return async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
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
  };
}
