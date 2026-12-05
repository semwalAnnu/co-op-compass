import { addWeeks, differenceInCalendarDays, format, startOfWeek, subDays } from "date-fns";
import type { Application, Status, StatusEvent } from "@/shared/contract";
import { daysUntil } from "@/lib/dates";

export type Range = "7" | "30" | "90" | "all";

export const RANGE_LABELS: Record<Range, string> = {
  "7": "Last 7 days",
  "30": "Last 30 days",
  "90": "Last 90 days",
  all: "All time",
};

export function rangeStart(range: Range, now: Date = new Date()): Date | null {
  if (range === "all") return null;
  return subDays(now, Number(range));
}

export function inRange(iso: string, since: Date | null): boolean {
  return since === null || new Date(iso).getTime() >= since.getTime();
}

const PAST_APPLIED: Status[] = ["APPLIED", "INTERVIEW", "OFFER"];

function reachedStatuses(app: Application, events: StatusEvent[]): Set<Status> {
  const reached = new Set<Status>([app.status]);
  for (const e of events) reached.add(e.toStatus);
  if (app.appliedAt) reached.add("APPLIED");
  return reached;
}

function eventsByApplication(events: StatusEvent[]): Map<string, StatusEvent[]> {
  const map = new Map<string, StatusEvent[]>();
  for (const e of events) {
    const list = map.get(e.applicationId);
    if (list) list.push(e);
    else map.set(e.applicationId, [e]);
  }
  for (const list of map.values()) list.sort((a, b) => a.at.localeCompare(b.at));
  return map;
}

export type Kpis = {
  total: number;
  applied: number;
  responded: number;
  responseRate: number | null;
  offers: number;
};

export function scopeApplications(apps: Application[], since: Date | null): Application[] {
  return apps.filter((a) => inRange(a.createdAt, since));
}

export function computeKpis(apps: Application[], events: StatusEvent[], since: Date | null): Kpis {
  const scoped = scopeApplications(apps, since);
  const byApp = eventsByApplication(events);
  let applied = 0;
  let responded = 0;
  let offers = 0;
  for (const app of scoped) {
    const reached = reachedStatuses(app, byApp.get(app.id) ?? []);
    const didApply = PAST_APPLIED.some((s) => reached.has(s));
    if (didApply) applied += 1;
    if (didApply && (reached.has("INTERVIEW") || reached.has("OFFER"))) responded += 1;
    if (reached.has("OFFER")) offers += 1;
  }
  return {
    total: scoped.length,
    applied,
    responded,
    responseRate: applied === 0 ? null : responded / applied,
    offers,
  };
}

export type FunnelStep = { status: Status; count: number; rate: number | null };

export function computeFunnel(apps: Application[], events: StatusEvent[], since: Date | null): FunnelStep[] {
  const scoped = scopeApplications(apps, since);
  const byApp = eventsByApplication(events);
  const counts: Record<"SAVED" | "APPLIED" | "INTERVIEW" | "OFFER", number> = {
    SAVED: scoped.length,
    APPLIED: 0,
    INTERVIEW: 0,
    OFFER: 0,
  };
  for (const app of scoped) {
    const reached = reachedStatuses(app, byApp.get(app.id) ?? []);
    if (reached.has("OFFER")) {
      counts.OFFER += 1;
      counts.INTERVIEW += 1;
      counts.APPLIED += 1;
    } else if (reached.has("INTERVIEW")) {
      counts.INTERVIEW += 1;
      counts.APPLIED += 1;
    } else if (reached.has("APPLIED")) {
      counts.APPLIED += 1;
    }
  }
  const order = ["SAVED", "APPLIED", "INTERVIEW", "OFFER"] as const;
  return order.map((status, i) => {
    const prev = i === 0 ? null : counts[order[i - 1]];
    return { status, count: counts[status], rate: prev ? counts[status] / prev : prev === 0 ? 0 : null };
  });
}

export type WeekBucket = { weekStart: string; label: string; count: number };

export function appliedDate(app: Application, events: StatusEvent[]): string | null {
  if (app.appliedAt) return app.appliedAt;
  const first = events
    .filter((e) => e.applicationId === app.id && PAST_APPLIED.includes(e.toStatus))
    .reduce<string | null>((min, e) => (min === null || e.at < min ? e.at : min), null);
  return first;
}

export function computeWeekly(
  apps: Application[],
  since: Date | null,
  now: Date = new Date(),
  events: StatusEvent[] = [],
): WeekBucket[] {
  const byApp = eventsByApplication(events);
  const dates = apps
    .map((a) => appliedDate(a, byApp.get(a.id) ?? []))
    .filter((d): d is string => !!d && inRange(d, since));
  const lastWeek = startOfWeek(now, { weekStartsOn: 1 });
  let firstWeek = since ? startOfWeek(since, { weekStartsOn: 1 }) : null;
  if (!firstWeek) {
    const earliest = dates.reduce<string | null>((min, d) => (min === null || d < min ? d : min), null);
    firstWeek = startOfWeek(earliest ? new Date(earliest) : now, { weekStartsOn: 1 });
    const floor = addWeeks(lastWeek, -25);
    if (firstWeek < floor) firstWeek = floor;
  }
  const buckets: WeekBucket[] = [];
  for (let w = firstWeek; w <= lastWeek; w = addWeeks(w, 1)) {
    buckets.push({ weekStart: format(w, "yyyy-MM-dd"), label: format(w, "MMM d"), count: 0 });
  }
  if (buckets.length === 0) return buckets;
  const index = new Map(buckets.map((b, i) => [b.weekStart, i]));
  for (const d of dates) {
    const key = format(startOfWeek(new Date(d), { weekStartsOn: 1 }), "yyyy-MM-dd");
    const i = index.get(key);
    if (i !== undefined) buckets[i].count += 1;
  }
  return buckets;
}

export type StageDuration = { status: Status; avgDays: number | null; samples: number };

export function computeStageDurations(
  apps: Application[],
  events: StatusEvent[],
  since: Date | null,
  now: Date = new Date(),
): StageDuration[] {
  const byApp = eventsByApplication(events);
  const totals: Partial<Record<Status, { days: number; n: number }>> = {};
  for (const app of apps) {
    const list = byApp.get(app.id) ?? [];
    for (let i = 0; i < list.length; i++) {
      const start = list[i];
      const end = list[i + 1];
      const endAt = end ? new Date(end.at) : now;
      if (since && endAt < since) continue;
      if (start.toStatus === "OFFER" || start.toStatus === "REJECTED") continue;
      const days = Math.max(0, differenceInCalendarDays(endAt, new Date(start.at)));
      const t = (totals[start.toStatus] ??= { days: 0, n: 0 });
      t.days += days;
      t.n += 1;
    }
  }
  return (["SAVED", "APPLIED", "INTERVIEW"] as const).map((status) => {
    const t = totals[status];
    return { status, avgDays: t && t.n > 0 ? t.days / t.n : null, samples: t?.n ?? 0 };
  });
}

export function upcomingDeadlines(apps: Application[], now: Date = new Date(), limit = 6): Application[] {
  return apps
    .filter((a) => a.deadline && (a.status === "SAVED" || a.status === "APPLIED") && daysUntil(a.deadline, now) >= 0)
    .sort((a, b) => (a.deadline as string).localeCompare(b.deadline as string))
    .slice(0, limit);
}
