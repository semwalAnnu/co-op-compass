import { beforeEach, describe, expect, it } from "vitest";
import { POSITION_GAP } from "@/shared/contract";
import { createDemoRepo, DEMO_STORAGE_KEY } from "@/lib/repo/demo-repo";
import { ApiError } from "@/lib/repo/types";

function memory() {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
}

const now = new Date("2026-12-03T12:00:00.000Z");
let counter = 0;
const setup = (storage = memory()) =>
  ({ storage, repo: createDemoRepo({ storage, now: () => now, newId: () => `id-${++counter}` }) });

describe("demoRepo", () => {
  beforeEach(() => {
    counter = 0;
  });

  it("seeds about 25 applications across every status", async () => {
    const { repo, storage } = setup();
    const apps = await repo.list();
    expect(apps.length).toBeGreaterThanOrEqual(20);
    expect(new Set(apps.map((a) => a.status))).toEqual(new Set(["SAVED", "APPLIED", "INTERVIEW", "OFFER", "REJECTED"]));
    expect(storage.map.has(DEMO_STORAGE_KEY)).toBe(true);
    expect(apps.every((a) => new Date(a.createdAt) <= now)).toBe(true);
  });

  it("backdates a status history for every seeded application", async () => {
    const { repo } = setup();
    const apps = await repo.list();
    const events = await repo.allEvents();
    for (const app of apps) {
      const own = events.filter((e) => e.applicationId === app.id);
      expect(own[0].fromStatus).toBeNull();
      expect(own.at(-1)?.toStatus).toBe(app.status);
    }
  });

  it("creates at the end of the column with a creation event", async () => {
    const { repo } = setup();
    const before = (await repo.list()).filter((a) => a.status === "APPLIED");
    const max = Math.max(...before.map((a) => a.position));
    const created = await repo.create({ company: "Acme", role: "Dev Co-op", status: "APPLIED" });
    expect(created.position).toBe(max + POSITION_GAP);
    expect(created.appliedAt).not.toBeNull();
    const events = await repo.events(created.id);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ fromStatus: null, toStatus: "APPLIED" });
  });

  it("records a status event only when the status changes", async () => {
    const { repo } = setup();
    const app = await repo.create({ company: "Acme", role: "Dev" });
    await repo.move(app.id, { status: "SAVED", position: 5 });
    expect(await repo.events(app.id)).toHaveLength(1);

    const moved = await repo.move(app.id, { status: "APPLIED", position: 10 });
    expect(moved.status).toBe("APPLIED");
    expect(moved.appliedAt).toBe(now.toISOString());
    const events = await repo.events(app.id);
    expect(events.at(-1)).toMatchObject({ fromStatus: "SAVED", toStatus: "APPLIED" });
  });

  it("persists changes across instances sharing storage", async () => {
    const storage = memory();
    const a = setup(storage).repo;
    const created = await a.create({ company: "Persisted Inc", role: "Intern" });
    const b = createDemoRepo({ storage, now: () => now });
    expect((await b.get(created.id)).company).toBe("Persisted Inc");
  });

  it("updates fields and rejects empty patches", async () => {
    const { repo } = setup();
    const [first] = await repo.list();
    const updated = await repo.update(first.id, { notes: "Follow up Monday" });
    expect(updated.notes).toBe("Follow up Monday");
    await expect(repo.update(first.id, {})).rejects.toBeInstanceOf(ApiError);
  });

  it("deletes the application and its history", async () => {
    const { repo } = setup();
    const [first] = await repo.list();
    await repo.remove(first.id);
    await expect(repo.get(first.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect((await repo.allEvents()).some((e) => e.applicationId === first.id)).toBe(false);
  });

  it("creates a batch", async () => {
    const { repo } = setup();
    const created = await repo.createBatch({
      applications: [
        { company: "One", role: "A" },
        { company: "Two", role: "B" },
      ],
    });
    expect(created).toHaveLength(2);
    expect(created[1].position).toBeGreaterThan(created[0].position);
  });

  it("auto-fills from common job board links", async () => {
    const { repo } = setup();
    const [lever, plain, bad] = await repo.extract([
      "https://jobs.lever.co/wealthsimple/backend-developer-co-op",
      "https://careers.example.com/jobs/12345",
      "not a url",
    ]);
    expect(lever).toMatchObject({ ok: true, company: "Wealthsimple", role: "Backend Developer Co Op" });
    expect(plain).toMatchObject({ ok: true, company: "Example" });
    expect(bad.ok).toBe(false);
  });

  it("resets to the seed", async () => {
    const { repo } = setup();
    const before = await repo.list();
    await repo.remove(before[0].id);
    await repo.reset();
    expect(await repo.list()).toHaveLength(before.length);
  });
});

describe("demoRepo rebalance", () => {
  it("renumbers a column in steps of the gap, keeping order", async () => {
    const repo = createDemoRepo({ storage: memory(), now: () => now, newId: () => `r-${Math.random()}` });
    const a = await repo.create({ company: "A", role: "x" });
    const b = await repo.create({ company: "B", role: "x" });
    await repo.move(b.id, { status: "SAVED", position: -5 });
    const column = await repo.rebalance("SAVED");
    expect(column.map((c) => c.position)).toEqual(column.map((_, i) => (i + 1) * POSITION_GAP));
    expect(column[0].id).toBe(b.id);
    expect(column.findIndex((c) => c.id === a.id)).toBe(column.length - 1);
  });
});

describe("demoRepo stored state", () => {
  it("reseeds when stored data doesn't match the schema", async () => {
    const storage = memory();
    storage.setItem(
      DEMO_STORAGE_KEY,
      JSON.stringify({ applications: [{ id: "x", company: 5, status: "NOPE" }], events: [] }),
    );
    const repo = createDemoRepo({ storage, now: () => now });
    const apps = await repo.list();
    expect(apps.length).toBeGreaterThanOrEqual(20);
    expect(apps.some((a) => a.id === "x")).toBe(false);
  });

  it("reseeds when stored data isn't JSON", async () => {
    const storage = memory();
    storage.setItem(DEMO_STORAGE_KEY, "{oops");
    expect((await createDemoRepo({ storage, now: () => now }).list()).length).toBeGreaterThanOrEqual(20);
  });
});
