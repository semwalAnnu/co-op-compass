import { describe, expect, it } from "vitest";
import {
  computeFunnel,
  computeKpis,
  computeStageDurations,
  computeWeekly,
  rangeStart,
  upcomingDeadlines,
} from "@/lib/analytics";
import { makeApp, makeEvent } from "./fixtures";

const now = new Date("2026-12-03T12:00:00.000Z");

const apps = [
  makeApp({ id: "a", status: "SAVED", createdAt: "2026-11-30T10:00:00.000Z", deadline: "2026-12-05" }),
  makeApp({
    id: "b",
    status: "APPLIED",
    createdAt: "2026-11-20T10:00:00.000Z",
    appliedAt: "2026-11-21T10:00:00.000Z",
    deadline: "2026-12-04",
  }),
  makeApp({
    id: "c",
    status: "INTERVIEW",
    createdAt: "2026-11-10T10:00:00.000Z",
    appliedAt: "2026-11-11T10:00:00.000Z",
  }),
  makeApp({
    id: "d",
    status: "REJECTED",
    createdAt: "2026-09-01T10:00:00.000Z",
    appliedAt: "2026-09-02T10:00:00.000Z",
  }),
  makeApp({
    id: "e",
    status: "OFFER",
    createdAt: "2026-10-01T10:00:00.000Z",
    appliedAt: "2026-10-02T10:00:00.000Z",
    deadline: "2026-12-01",
  }),
];

const events = [
  makeEvent("a", null, "SAVED", "2026-11-30T10:00:00.000Z"),
  makeEvent("b", null, "SAVED", "2026-11-20T10:00:00.000Z"),
  makeEvent("b", "SAVED", "APPLIED", "2026-11-21T10:00:00.000Z", 1),
  makeEvent("c", null, "SAVED", "2026-11-10T10:00:00.000Z"),
  makeEvent("c", "SAVED", "APPLIED", "2026-11-11T10:00:00.000Z", 1),
  makeEvent("c", "APPLIED", "INTERVIEW", "2026-11-21T10:00:00.000Z", 2),
  makeEvent("d", null, "SAVED", "2026-09-01T10:00:00.000Z"),
  makeEvent("d", "SAVED", "APPLIED", "2026-09-02T10:00:00.000Z", 1),
  makeEvent("d", "APPLIED", "INTERVIEW", "2026-09-10T10:00:00.000Z", 2),
  makeEvent("d", "INTERVIEW", "REJECTED", "2026-09-20T10:00:00.000Z", 3),
  makeEvent("e", null, "SAVED", "2026-10-01T10:00:00.000Z"),
  makeEvent("e", "SAVED", "APPLIED", "2026-10-02T10:00:00.000Z", 1),
  makeEvent("e", "APPLIED", "INTERVIEW", "2026-10-12T10:00:00.000Z", 2),
  makeEvent("e", "INTERVIEW", "OFFER", "2026-10-30T10:00:00.000Z", 3),
];

describe("computeKpis", () => {
  it("counts everything for all time", () => {
    const k = computeKpis(apps, events, null);
    expect(k.total).toBe(5);
    expect(k.applied).toBe(4);
    expect(k.responded).toBe(3);
    expect(k.responseRate).toBeCloseTo(0.75);
    expect(k.offers).toBe(1);
  });

  it("scopes to applications created in range", () => {
    const k = computeKpis(apps, events, rangeStart("30", now));
    expect(k.total).toBe(3);
    expect(k.applied).toBe(2);
    expect(k.responded).toBe(1);
    expect(k.responseRate).toBeCloseTo(0.5);
    expect(k.offers).toBe(0);
  });

  it("returns a null response rate when nothing was applied to", () => {
    expect(computeKpis([apps[0]], events, null).responseRate).toBeNull();
  });
});

describe("computeFunnel", () => {
  it("counts applications that reached each stage", () => {
    const f = computeFunnel(apps, events, null);
    expect(f.map((s) => [s.status, s.count])).toEqual([
      ["SAVED", 5],
      ["APPLIED", 4],
      ["INTERVIEW", 3],
      ["OFFER", 1],
    ]);
    expect(f[0].rate).toBeNull();
    expect(f[1].rate).toBeCloseTo(0.8);
  });
});

describe("computeWeekly", () => {
  it("buckets applied dates by Monday-start week", () => {
    const weeks = computeWeekly(apps, rangeStart("30", now), now);
    const total = weeks.reduce((n, w) => n + w.count, 0);
    expect(total).toBe(2);
    expect(weeks.at(-1)?.weekStart).toBe("2026-11-30");
    const nov16 = weeks.find((w) => w.weekStart === "2026-11-16");
    expect(nov16?.count).toBe(1);
  });

  it("falls back to the first event into Applied or later when appliedAt is missing", () => {
    const noApplied = [makeApp({ id: "z", status: "INTERVIEW", createdAt: "2026-11-01T10:00:00.000Z", appliedAt: null })];
    const zEvents = [
      makeEvent("z", null, "SAVED", "2026-11-01T10:00:00.000Z"),
      makeEvent("z", "SAVED", "INTERVIEW", "2026-11-24T10:00:00.000Z", 1),
    ];
    const weeks = computeWeekly(noApplied, rangeStart("30", now), now, zEvents);
    expect(weeks.find((w) => w.weekStart === "2026-11-23")?.count).toBe(1);
    expect(weeks.reduce((n, w) => n + w.count, 0)).toBe(1);
  });

  it("returns empty buckets rather than nothing when there is no data", () => {
    const weeks = computeWeekly([], rangeStart("7", now), now);
    expect(weeks.length).toBeGreaterThan(0);
    expect(weeks.every((w) => w.count === 0)).toBe(true);
  });
});

describe("computeStageDurations", () => {
  it("averages time spent in each active stage", () => {
    const durations = computeStageDurations(apps, events, null, now);
    const interview = durations.find((d) => d.status === "INTERVIEW");
    expect(interview?.samples).toBe(3);
    expect(interview?.avgDays).toBeCloseTo((12 + 10 + 18) / 3);
    const saved = durations.find((d) => d.status === "SAVED");
    expect(saved?.samples).toBe(5);
  });
});

describe("upcomingDeadlines", () => {
  it("lists open deadlines soonest first and skips past or closed ones", () => {
    expect(upcomingDeadlines(apps, now).map((a) => a.id)).toEqual(["b", "a"]);
  });
});
