import { differenceInCalendarDays, differenceInDays, format, parseISO } from "date-fns";

export type DeadlineTone = "overdue" | "urgent" | "soon" | "later";

export function parseDay(day: string): Date {
  return parseISO(day);
}

export function todayISO(now: Date = new Date()): string {
  return format(now, "yyyy-MM-dd");
}

export function daysUntil(day: string, now: Date = new Date()): number {
  return differenceInCalendarDays(parseDay(day), now);
}

export function deadlineTone(day: string, now: Date = new Date()): DeadlineTone {
  const d = daysUntil(day, now);
  if (d < 0) return "overdue";
  if (d <= 3) return "urgent";
  if (d <= 7) return "soon";
  return "later";
}

export function deadlineLabel(day: string, now: Date = new Date()): string {
  const d = daysUntil(day, now);
  if (d < -1) return `${Math.abs(d)}d overdue`;
  if (d === -1) return "Due yesterday";
  if (d === 0) return "Due today";
  if (d === 1) return "Due tomorrow";
  if (d <= 7) return `Due in ${d}d`;
  return `Due ${format(parseDay(day), "MMM d")}`;
}

export function daysSince(iso: string, now: Date = new Date()): number {
  return Math.max(0, differenceInDays(now, new Date(iso)));
}

export function stageAge(iso: string, now: Date = new Date()): string {
  const d = daysSince(iso, now);
  if (d === 0) return "today";
  if (d < 7) return `${d}d`;
  if (d < 60) return `${Math.floor(d / 7)}w`;
  return `${Math.floor(d / 30)}mo`;
}

export function formatDay(day: string): string {
  return format(parseDay(day), "MMM d, yyyy");
}

export function formatTimestamp(iso: string): string {
  return format(new Date(iso), "MMM d, yyyy · h:mm a");
}
