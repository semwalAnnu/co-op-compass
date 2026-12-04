"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import type { Application } from "@/shared/contract";
import { CompanyLogo } from "@/components/application/company-logo";
import { StatusBadge } from "@/components/ui/status-badge";
import { stageAge } from "@/lib/dates";
import { WORK_MODE_LABELS, statusRank } from "@/lib/statuses";
import { cn } from "@/lib/utils";
import { DeadlineChip } from "./deadline-chip";

type SortKey = "company" | "role" | "status" | "location" | "deadline" | "updated";
type Sort = { key: SortKey; dir: "asc" | "desc" };

const COLUMNS: { key: SortKey; label: string; className?: string }[] = [
  { key: "company", label: "Company" },
  { key: "role", label: "Role", className: "min-w-56" },
  { key: "status", label: "Status" },
  { key: "location", label: "Location", className: "hidden lg:table-cell" },
  { key: "deadline", label: "Deadline" },
  { key: "updated", label: "In stage", className: "text-right" },
];

function compare(a: Application, b: Application, key: SortKey): number {
  switch (key) {
    case "company":
      return a.company.localeCompare(b.company);
    case "role":
      return a.role.localeCompare(b.role);
    case "status":
      return statusRank(a.status) - statusRank(b.status) || a.position - b.position;
    case "location":
      return (a.location ?? "~").localeCompare(b.location ?? "~");
    case "deadline":
      return (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999");
    case "updated":
      return b.statusChangedAt.localeCompare(a.statusChangedAt);
  }
}

export function sortApplications(apps: Application[], sort: Sort): Application[] {
  const sorted = [...apps].sort((a, b) => compare(a, b, sort.key));
  return sort.dir === "asc" ? sorted : sorted.reverse();
}

export function TableView({
  applications,
  onOpen,
  now,
}: {
  applications: Application[];
  onOpen: (id: string) => void;
  now?: Date;
}) {
  const [sort, setSort] = useState<Sort>({ key: "status", dir: "asc" });
  const rows = useMemo(() => sortApplications(applications, sort), [applications, sort]);

  function toggle(key: SortKey) {
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-surface shadow-card scrollbar-thin">
      <table className="w-full min-w-[720px] border-collapse text-[13px]">
        <caption className="sr-only">Applications, sorted by {sort.key} {sort.dir === "asc" ? "ascending" : "descending"}</caption>
        <thead>
          <tr className="border-b border-line bg-surface-sunken/60">
            {COLUMNS.map((col) => {
              const active = sort.key === col.key;
              const Icon = !active ? ChevronsUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown;
              return (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
                  className={cn("h-9 px-3 text-left font-medium text-ink-muted", col.className)}
                >
                  <button
                    type="button"
                    onClick={() => toggle(col.key)}
                    className={cn(
                      "-mx-1 inline-flex items-center gap-1 rounded-sm px-1 hover:text-ink",
                      active && "text-ink",
                      col.className?.includes("text-right") && "flex-row-reverse",
                    )}
                  >
                    {col.label}
                    <Icon className={cn("size-3", !active && "opacity-50")} aria-hidden />
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((app) => (
            <tr
              key={app.id}
              tabIndex={0}
              onClick={() => onOpen(app.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onOpen(app.id);
                }
              }}
              aria-label={`${app.role} at ${app.company}`}
              className="cursor-pointer border-b border-line outline-none transition-colors last:border-0 hover:bg-surface-sunken/70 focus-visible:bg-meridian-soft/50 focus-visible:shadow-[inset_2px_0_0_var(--meridian)]"
            >
              <td className="h-10 px-3">
                <span className="flex items-center gap-2 font-medium text-ink">
                  <CompanyLogo company={app.company} src={app.companyLogo} size="sm" />
                  <span className="truncate">{app.company}</span>
                </span>
              </td>
              <td className="max-w-80 truncate px-3 text-ink-soft">{app.role}</td>
              <td className="px-3">
                <StatusBadge status={app.status} />
              </td>
              <td className="hidden px-3 text-ink-muted lg:table-cell">
                {app.location ?? "—"}
                {app.workMode && <span className="text-ink-faint"> ({WORK_MODE_LABELS[app.workMode]})</span>}
              </td>
              <td className="px-3">
                {app.deadline ? <DeadlineChip deadline={app.deadline} now={now} /> : <span className="text-ink-faint">—</span>}
              </td>
              <td className="px-3 text-right font-mono text-[12px] text-ink-muted tabular">{stageAge(app.statusChangedAt, now)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
