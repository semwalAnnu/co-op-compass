import { afterEach, describe, expect, it, vi } from "vitest";
import { createApiRepo } from "@/lib/repo/api-repo";
import { ApiError } from "@/lib/repo/types";

const BASE = "https://api.test";

function json(status: number, body: unknown, headers: Record<string, string> = {}) {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

afterEach(() => vi.restoreAllMocks());

describe("apiRepo", () => {
  it("sends the session token as a bearer header", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(json(200, []));
    await createApiRepo(async () => "tok", BASE).list();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${BASE}/v1/applications`);
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer tok");
  });

  it("refuses to call the API without a token", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    await expect(createApiRepo(async () => null, BASE).list()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("retries once with a fresh token after a 401", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(json(401, { error: { code: "UNAUTHORIZED", message: "expired" } }))
      .mockResolvedValueOnce(json(200, []));
    const getToken = vi.fn(async (opts?: { skipCache?: boolean }) => (opts?.skipCache ? "fresh" : "stale"));
    await createApiRepo(getToken, BASE).list();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(getToken).toHaveBeenLastCalledWith({ skipCache: true });
    expect(new Headers(fetchMock.mock.calls[1][1]?.headers).get("Authorization")).toBe("Bearer fresh");
  });

  it("gives up after the second 401", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async () => json(401, { error: { code: "UNAUTHORIZED", message: "nope" } }));
    await expect(createApiRepo(async () => "t", BASE).list()).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 401 });
  });

  it("maps error bodies and Retry-After to ApiError", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      json(429, { error: { code: "RATE_LIMITED", message: "slow down" } }, { "Retry-After": "12" }),
    );
    const err = await createApiRepo(async () => "t", BASE).list().catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ code: "RATE_LIMITED", status: 429, retryAfter: 12 });
  });

  it("handles 204 on delete without parsing a body", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 204 }));
    await expect(createApiRepo(async () => "t", BASE).remove("x")).resolves.toBeUndefined();
  });

  it("posts the rebalance body", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(json(200, []));
    await createApiRepo(async () => "t", BASE).rebalance("APPLIED");
    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE}/v1/applications/rebalance`);
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({ status: "APPLIED" });
  });
});
