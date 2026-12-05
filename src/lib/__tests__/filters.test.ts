import { describe, expect, it } from "vitest";
import { applyFilters, EMPTY_FILTERS } from "@/lib/filters";
import { deadlineTone } from "@/lib/dates";
import { makeApp } from "./fixtures";

const now = new Date("2026-12-03T12:00:00");

const apps = [
  makeApp({ id: "1", company: "Shopify", workMode: "REMOTE", deadline: "2026-12-05" }),
  makeApp({ id: "2", company: "RBC", role: "Data Co-op", workMode: "HYBRID", deadline: "2026-12-20" }),
  makeApp({ id: "3", company: "Faire", workMode: "ONSITE", deadline: "2026-12-01" }),
];

describe("applyFilters", () => {
  it("returns everything without filters", () => {
    expect(applyFilters(apps, EMPTY_FILTERS, now)).toHaveLength(3);
  });
  it("matches company and role text", () => {
    expect(applyFilters(apps, { ...EMPTY_FILTERS, query: "data" }, now).map((a) => a.id)).toEqual(["2"]);
  });
  it("filters by work mode and due this week", () => {
    expect(applyFilters(apps, { ...EMPTY_FILTERS, workModes: ["REMOTE", "ONSITE"] }, now)).toHaveLength(2);
    expect(applyFilters(apps, { ...EMPTY_FILTERS, dueThisWeek: true }, now).map((a) => a.id)).toEqual(["1"]);
  });
});

describe("deadlineTone", () => {
  it("flags overdue and urgent deadlines", () => {
    expect(deadlineTone("2026-12-01", now)).toBe("overdue");
    expect(deadlineTone("2026-12-06", now)).toBe("urgent");
    expect(deadlineTone("2026-12-09", now)).toBe("soon");
    expect(deadlineTone("2026-12-30", now)).toBe("later");
  });
});
