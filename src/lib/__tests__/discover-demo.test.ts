import { describe, expect, it } from "vitest";
import { JOB_LEVELS, JobSchema, ProfileSchema } from "@/shared/contract";
import { upcomingTerms } from "@/shared/matching";
import { ALL_SKILLS } from "@/shared/skills";
import { buildJobFixture } from "@/lib/repo/discover-fixture";
import { createDemoDiscoverRepo, DEMO_DISCOVER_KEY } from "@/lib/repo/discover-demo";

const NOW = new Date("2026-12-04T12:00:00Z");

function memory() {
  const map = new Map<string, string>();
  return { map, getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k) };
}

const profileInput = { skills: ["React"], levels: ["COOP" as const], terms: [], locations: ["Toronto"], remoteOk: true };

describe("job fixture", () => {
  const jobs = buildJobFixture(NOW);

  it("has about sixty valid postings with unique ids", () => {
    expect(jobs.length).toBeGreaterThanOrEqual(55);
    expect(new Set(jobs.map((j) => j.id)).size).toBe(jobs.length);
    for (const job of jobs) expect(JobSchema.safeParse(job).success).toBe(true);
  });

  it("only links to example.com and uses the shared skill vocabulary", () => {
    for (const job of jobs) {
      expect(new URL(job.url).hostname).toBe("example.com");
      for (const tag of job.tags) expect(ALL_SKILLS).toContain(tag);
    }
  });

  it("spreads across levels, countries, remote and upcoming terms", () => {
    for (const level of JOB_LEVELS) expect(jobs.some((j) => j.level === level)).toBe(true);
    expect(jobs.some((j) => j.country === "CA")).toBe(true);
    expect(jobs.some((j) => j.country === "US")).toBe(true);
    expect(jobs.some((j) => j.workMode === "REMOTE")).toBe(true);
    const terms = new Set(upcomingTerms(NOW, 6));
    for (const job of jobs) if (job.term) expect(terms.has(job.term)).toBe(true);
  });

  it("keeps postings recent", () => {
    for (const job of jobs) {
      const age = NOW.getTime() - new Date(job.postedAt as string).getTime();
      expect(age).toBeGreaterThan(0);
      expect(age).toBeLessThan(14 * 24 * 3600 * 1000);
    }
  });
});

describe("demo discover repo", () => {
  const make = (storage = memory()) => ({ storage, repo: createDemoDiscoverRepo({ storage, now: () => NOW }) });

  it("lists newest first with a refresh time", async () => {
    const { repo } = make();
    const res = await repo.listJobs();
    expect(res.refreshedAt).toBe(new Date(NOW.getTime() - 3 * 3600 * 1000).toISOString());
    const posted = res.jobs.map((j) => j.postedAt as string);
    expect([...posted].sort().reverse()).toEqual(posted);
  });

  it("filters by level and country", async () => {
    const { repo } = make();
    const coop = await repo.listJobs({ level: "COOP" });
    expect(coop.jobs.length).toBeGreaterThan(0);
    expect(coop.jobs.every((j) => j.level === "COOP")).toBe(true);
    const us = await repo.listJobs({ country: "US", level: "INTERNSHIP" });
    expect(us.jobs.every((j) => j.country === "US" && j.level === "INTERNSHIP")).toBe(true);
  });

  it("hides dismissed postings until they are restored, across instances", async () => {
    const { storage, repo } = make();
    const [first] = (await repo.listJobs()).jobs;
    await repo.dismiss(first.id);
    await repo.dismiss(first.id);
    const again = createDemoDiscoverRepo({ storage, now: () => NOW });
    expect((await again.listJobs()).jobs.some((j) => j.id === first.id)).toBe(false);
    await again.undismiss(first.id);
    expect((await repo.listJobs()).jobs.some((j) => j.id === first.id)).toBe(true);
  });

  it("saves, reads and deletes a profile", async () => {
    const { repo } = make();
    expect(await repo.getProfile()).toBeNull();
    const saved = await repo.saveProfile(profileInput);
    expect(ProfileSchema.parse(saved)).toMatchObject({ ...profileInput, updatedAt: NOW.toISOString() });
    expect(await repo.getProfile()).toEqual(saved);
    await repo.deleteProfile();
    expect(await repo.getProfile()).toBeNull();
  });

  it("rejects an invalid profile", async () => {
    const { repo } = make();
    await expect(repo.saveProfile({ ...profileInput, terms: ["SOMETIME"] })).rejects.toMatchObject({ code: "VALIDATION" });
  });

  it("recovers from unreadable storage and resets cleanly", async () => {
    const storage = memory();
    storage.setItem(DEMO_DISCOVER_KEY, "{nope");
    const { repo } = make(storage);
    expect(await repo.getProfile()).toBeNull();
    await repo.saveProfile(profileInput);
    await repo.reset();
    expect(storage.map.has(DEMO_DISCOVER_KEY)).toBe(false);
    expect(await repo.getProfile()).toBeNull();
  });
});
