"use client";

import { memo } from "react";
import { ArrowUpRight, Building2, CalendarDays, Check, EyeOff, Laptop, Loader2, MapPin, Plus } from "lucide-react";
import { JOB_LEVEL_LABELS, type Job } from "@/shared/contract";
import { formatTerm, type MatchResult } from "@/shared/matching";
import { CompanyLogo } from "@/components/application/company-logo";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { WORK_MODE_LABELS } from "@/lib/statuses";
import { safeHttpUrl } from "@/lib/utils";
import { postedAgo } from "./format";
import { ScoreBadge } from "./score-badge";

export type RankedJob = Job & { match: MatchResult };

export type BoardState = "none" | "saving" | "saved";

type Props = {
  job: RankedJob;
  now: Date;
  boardState: BoardState;
  onSave: (job: RankedJob) => void;
  onHide: (job: RankedJob) => void;
};

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <li className="inline-flex h-5 items-center rounded-xs bg-surface-sunken px-1.5 text-[11.5px] text-ink-muted">{children}</li>
  );
}

export const JobRow = memo(function JobRow({ job, now, boardState, onSave, onHide }: Props) {
  const href = safeHttpUrl(job.url);
  const ModeIcon = job.workMode === "REMOTE" ? Laptop : Building2;
  const posted = postedAgo(job.postedAt, now);
  const skills = job.match.matchedSkills;
  const extraReasons = job.match.reasons.slice(skills.length > 0 ? 1 : 0);
  const titleId = `job-${job.id.replace(/[^a-zA-Z0-9_-]/g, "-")}`;

  return (
    <li aria-labelledby={`${titleId} ${titleId}-co`} className="group flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-surface-sunken/50 sm:flex-row sm:items-start sm:gap-4">
      <div className="flex min-w-0 flex-1 gap-3">
        <ScoreBadge score={job.match.score} className="mt-0.5" />
        <CompanyLogo company={job.company} src={null} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <h3 id={titleId} className="min-w-0 text-[14px] font-medium leading-snug text-ink">
              {job.title}
            </h3>
            {posted && (
              <span className="shrink-0 font-mono text-[11px] text-ink-faint tabular" title={job.postedAt ? new Date(job.postedAt).toLocaleString() : undefined}>
                <span className="sr-only">Posted </span>
                {posted}
              </span>
            )}
          </div>
          <p id={`${titleId}-co`} className="truncate text-[13px] text-ink-soft">
            {job.company}
          </p>

          <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-muted">
            {job.location && (
              <span className="flex min-w-0 items-center gap-1">
                <MapPin className="size-3 shrink-0" aria-hidden />
                <span className="truncate">{job.location}</span>
              </span>
            )}
            {job.workMode && (
              <span className="flex items-center gap-1">
                <ModeIcon className="size-3" aria-hidden />
                {WORK_MODE_LABELS[job.workMode]}
              </span>
            )}
            {job.term && (
              <span className="flex items-center gap-1">
                <CalendarDays className="size-3" aria-hidden />
                {formatTerm(job.term)}
              </span>
            )}
            <span>{JOB_LEVEL_LABELS[job.level]}</span>
          </div>

          {(skills.length > 0 || extraReasons.length > 0) && (
            <div className="mt-2 flex items-center gap-1.5">
              <span className="sr-only">Why it matches:</span>
              <ul className="flex flex-wrap gap-1">
                {skills.slice(0, 5).map((s) => (
                  <Chip key={s}>{s}</Chip>
                ))}
                {skills.length > 5 && <Chip>+{skills.length - 5} more</Chip>}
                {extraReasons.map((r) => (
                  <Chip key={`r-${r}`}>{r}</Chip>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 pl-12 sm:pl-0">
        {boardState === "saved" ? (
          <span className="inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium text-meridian-text">
            <Check className="size-3.5" aria-hidden /> On your board
          </span>
        ) : (
          <Button size="sm" disabled={boardState === "saving"} onClick={() => onSave(job)} aria-label={`Save ${job.title} at ${job.company} to board`}>
            {boardState === "saving" ? <Loader2 className="!size-3.5 animate-spin" /> : <Plus className="!size-3.5" />}
            Save to board
          </Button>
        )}
        {href && (
          <Tooltip content="View posting">
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`View posting for ${job.title} at ${job.company} (opens in a new tab)`}
              className="grid size-7 place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-sunken hover:text-ink"
            >
              <ArrowUpRight className="size-4" aria-hidden />
            </a>
          </Tooltip>
        )}
        <Tooltip content="Hide">
          <button
            type="button"
            onClick={() => onHide(job)}
            aria-label={`Hide ${job.title} at ${job.company}`}
            className="grid size-7 place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-sunken hover:text-ink"
          >
            <EyeOff className="size-4" aria-hidden />
          </button>
        </Tooltip>
      </div>
    </li>
  );
});
