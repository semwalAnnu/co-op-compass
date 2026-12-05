"use client";

import { forwardRef, type HTMLAttributes } from "react";
import { Building2, Laptop, MapPin } from "lucide-react";
import type { Application } from "@/shared/contract";
import { CompanyLogo } from "@/components/application/company-logo";
import { stageAge } from "@/lib/dates";
import { WORK_MODE_LABELS } from "@/lib/statuses";
import { cn } from "@/lib/utils";
import { DeadlineChip } from "./deadline-chip";

type Props = HTMLAttributes<HTMLDivElement> & {
  application: Application;
  now?: Date;
  dragging?: boolean;
  overlay?: boolean;
};

export const ApplicationCard = forwardRef<HTMLDivElement, Props>(function ApplicationCard(
  { application: app, now, dragging, overlay, className, ...props },
  ref,
) {
  const showDeadline = app.deadline && app.status !== "OFFER" && app.status !== "REJECTED";
  const ModeIcon = app.workMode === "REMOTE" ? Laptop : Building2;
  return (
    <div
      ref={ref}
      className={cn(
        "group relative rounded-md border border-line bg-surface p-2.5 text-left shadow-card outline-none transition-[border-color,box-shadow,opacity] duration-150",
        "hover:border-line-strong focus-visible:border-meridian focus-visible:ring-3 focus-visible:ring-meridian/25",
        dragging && "opacity-40",
        overlay && "rotate-[1.5deg] cursor-grabbing border-line-strong shadow-lift",
        app.id.startsWith("temp-") && "opacity-70",
        className,
      )}
      {...props}
    >
      <div className="flex gap-2.5">
        <CompanyLogo company={app.company} src={app.companyLogo} />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-[13px] font-medium leading-snug text-ink">{app.role}</p>
          <p className="truncate text-[12px] text-ink-muted">{app.company}</p>
        </div>
      </div>

      {(app.location || app.workMode) && (
        <div className="mt-2 flex min-w-0 items-center gap-3 text-[11.5px] text-ink-muted">
          {app.location && (
            <span className="flex min-w-0 items-center gap-1">
              <MapPin className="size-3 shrink-0" aria-hidden />
              <span className="truncate">{app.location}</span>
            </span>
          )}
          {app.workMode && (
            <span className="flex shrink-0 items-center gap-1">
              <ModeIcon className="size-3" aria-hidden />
              {WORK_MODE_LABELS[app.workMode]}
            </span>
          )}
        </div>
      )}

      <div className="mt-2 flex items-center justify-between gap-2">
        {showDeadline ? <DeadlineChip deadline={app.deadline as string} now={now} /> : <span />}
        <span
          className="font-mono text-[11px] text-ink-faint tabular"
          title={`In this stage since ${new Date(app.statusChangedAt).toLocaleDateString()}`}
        >
          <span className="sr-only">Time in stage: </span>
          {stageAge(app.statusChangedAt, now)}
        </span>
      </div>
    </div>
  );
});
