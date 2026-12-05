import { afterEach, describe, expect, it, vi } from "vitest";
import { createApiDiscoverRepo, jobsPath } from "@/lib/repo/discover-api";

const BASE = "https://api.test";
afterEach(() => vi.restoreAllMocks());

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

describe("discover api repo", () => {
  it("leaves empty filters out of the jobs query", () => {
    expect(jobsPath()).toBe("/v1/jobs");
    expect(jobsPath({ level: "COOP", country: "CA" })).toBe("/v1/jobs?level=COOP&country=CA");
  });

  it("encodes job ids in dismiss paths", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response(null, { status: 204 }));
    const repo = createApiDiscoverRepo(async () => "t", BASE);
    await repo.dismiss("GREENHOUSE:acme:12");
    await repo.undismiss("GREENHOUSE:acme:12");
    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE}/v1/jobs/GREENHOUSE%3Aacme%3A12/dismiss`);
    expect(fetchMock.mock.calls[0][1]?.method).toBe("POST");
    expect(fetchMock.mock.calls[1][1]?.method).toBe("DELETE");
  });

  it("returns null when there is no profile", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(json(200, null));
    await expect(createApiDiscoverRepo(async () => "t", BASE).getProfile()).resolves.toBeNull();
  });

  it("puts the profile as JSON", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(json(200, { skills: [] }));
    const input = { skills: ["Go"], levels: [], terms: [], locations: [], remoteOk: false };
    await createApiDiscoverRepo(async () => "t", BASE).saveProfile(input);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${BASE}/v1/profile`);
    expect(init?.method).toBe("PUT");
    expect(JSON.parse(String(init?.body))).toEqual(input);
  });
});
