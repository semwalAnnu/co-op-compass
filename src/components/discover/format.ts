import { differenceInDays, differenceInHours, differenceInMinutes } from "date-fns";

export function timeAgo(iso: string, now: Date = new Date()): string {
  const then = new Date(iso);
  const minutes = differenceInMinutes(now, then);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = differenceInDays(now, then);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  const months = Math.floor(days / 30);
  return `${months} month${months === 1 ? "" : "s"} ago`;
}

export function postedAgo(iso: string | null, now: Date = new Date()): string | null {
  if (!iso) return null;
  const hours = differenceInHours(now, new Date(iso));
  if (hours < 1) return "Just now";
  if (hours < 24) return `${hours}h ago`;
  const days = differenceInDays(now, new Date(iso));
  if (days < 7) return `${days}d ago`;
  if (days < 60) return `${Math.floor(days / 7)}w ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

export function freshnessLine(refreshedAt: string | null, jobCount: number, now: Date = new Date()): string {
  if (!refreshedAt || jobCount === 0) return "First listings arrive after the next daily refresh";
  return `Updated ${timeAgo(refreshedAt, now)}`;
}

// Loose URL identity, so a posting saved earlier still counts as "on your board".
export function urlKey(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    const path = url.pathname.replace(/\/+$/, "");
    return `${url.hostname.replace(/^www\./, "").toLowerCase()}${path}${url.search}`;
  } catch {
    return null;
  }
}

export type ScoreBand = "strong" | "fair" | "weak";

export const STRONG_MATCH = 60;

export function scoreBand(score: number): ScoreBand {
  if (score >= STRONG_MATCH) return "strong";
  if (score >= 35) return "fair";
  return "weak";
}
