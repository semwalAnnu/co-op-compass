import type { Application, WorkMode } from "@/shared/contract";
import { daysUntil } from "@/lib/dates";

export type BoardFilters = {
  query: string;
  workModes: WorkMode[];
  dueThisWeek: boolean;
};

export const EMPTY_FILTERS: BoardFilters = { query: "", workModes: [], dueThisWeek: false };

export function hasActiveFilters(f: BoardFilters): boolean {
  return f.query.trim() !== "" || f.workModes.length > 0 || f.dueThisWeek;
}

export function matchesQuery(app: Application, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [app.company, app.role, app.location ?? "", app.notes ?? ""].some((v) => v.toLowerCase().includes(q));
}

export function applyFilters(apps: Application[], f: BoardFilters, now: Date = new Date()): Application[] {
  return apps.filter((app) => {
    if (!matchesQuery(app, f.query)) return false;
    if (f.workModes.length > 0 && (!app.workMode || !f.workModes.includes(app.workMode))) return false;
    if (f.dueThisWeek) {
      if (!app.deadline) return false;
      const d = daysUntil(app.deadline, now);
      if (d < 0 || d > 7) return false;
    }
    return true;
  });
}
