import { STATUSES, STATUS_LABELS, type Status, type WorkMode } from "@/shared/contract";

export { STATUSES, STATUS_LABELS };

type StatusStyle = {
  dot: string;
  bar: string;
  soft: string;
  text: string;
};

export const STATUS_STYLES: Record<Status, StatusStyle> = {
  SAVED: { dot: "bg-saved", bar: "bg-saved", soft: "bg-saved-soft", text: "text-saved-text" },
  APPLIED: { dot: "bg-applied", bar: "bg-applied", soft: "bg-applied-soft", text: "text-applied-text" },
  INTERVIEW: { dot: "bg-interview", bar: "bg-interview", soft: "bg-interview-soft", text: "text-interview-text" },
  OFFER: { dot: "bg-offer", bar: "bg-offer", soft: "bg-offer-soft", text: "text-offer-text" },
  REJECTED: { dot: "bg-rejected", bar: "bg-rejected", soft: "bg-rejected-soft", text: "text-rejected-text" },
};

export const STATUS_CHART_VARS: Record<Status, string> = {
  SAVED: "var(--status-saved)",
  APPLIED: "var(--status-applied)",
  INTERVIEW: "var(--status-interview)",
  OFFER: "var(--status-offer)",
  REJECTED: "var(--status-rejected)",
};

export const STATUS_HINTS: Record<Status, string> = {
  SAVED: "Postings you want to apply to",
  APPLIED: "Waiting to hear back",
  INTERVIEW: "Screens, technicals and onsites",
  OFFER: "Offers in hand",
  REJECTED: "Closed out",
};

export const WORK_MODE_LABELS: Record<WorkMode, string> = {
  ONSITE: "On-site",
  HYBRID: "Hybrid",
  REMOTE: "Remote",
};

const ORDER: Record<Status, number> = { SAVED: 0, APPLIED: 1, INTERVIEW: 2, OFFER: 3, REJECTED: 4 };

export function statusRank(status: Status): number {
  return ORDER[status];
}
