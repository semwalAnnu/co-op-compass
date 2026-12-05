"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Pencil, Radar, Star, X } from "lucide-react";
import { toast } from "sonner";
import { JOB_LEVEL_LABELS, JOB_LEVELS, type Application, type JobLevel, type Profile } from "@/shared/contract";
import { formatTerm, rankJobs } from "@/shared/matching";
import { useAppState } from "@/components/app/app-state";
import { EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useApplications, useCreateApplication } from "@/hooks/use-applications";
import { useDismissJob, useJobs } from "@/hooks/use-discover";
import { useRepo } from "@/lib/repo/context";
import { cn, safeHttpUrl } from "@/lib/utils";
import { freshnessLine, STRONG_MATCH, urlKey } from "./format";
import { JobRow, type BoardState, type RankedJob } from "./job-row";
import { ProfileSheet } from "./profile-sheet";

export const PAGE_SIZE = 50;

type Country = "ANY" | "CA" | "US";
type Filters = { level: JobLevel | "ALL"; country: Country; strongOnly: boolean };
const NO_FILTERS: Filters = { level: "ALL", country: "ANY", strongOnly: false };

function matchesQuery(job: RankedJob, q: string): boolean {
  if (!q) return true;
  const hay = `${job.title} ${job.company} ${job.location ?? ""} ${job.tags.join(" ")}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => hay.includes(word));
}

function boardIndex(apps: Application[] | undefined): Map<string, BoardState> {
  const map = new Map<string, BoardState>();
  for (const app of apps ?? []) {
    const key = urlKey(app.url);
    if (!key) continue;
    const state: BoardState = app.id.startsWith("temp-") ? "saving" : "saved";
    if (map.get(key) !== "saved") map.set(key, state);
  }
  return map;
}

function profileSummary(profile: Profile): string {
  const parts = [`${profile.skills.length} skill${profile.skills.length === 1 ? "" : "s"}`];
  if (profile.levels.length > 0) parts.push(profile.levels.map((l) => JOB_LEVEL_LABELS[l]).join(", "));
  if (profile.terms.length > 0) parts.push(profile.terms.slice(0, 3).map(formatTerm).join(", ") + (profile.terms.length > 3 ? "…" : ""));
  const places = [...profile.locations, ...(profile.remoteOk ? ["Remote"] : [])];
  if (places.length > 0) parts.push(places.join(", "));
  return parts.join(" · ");
}

export function ResultsSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4" aria-busy="true" aria-label="Loading postings">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-72" />
      </div>
      <Skeleton className="h-8 w-full max-w-md" />
      <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-card">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex gap-3 border-b border-line px-4 py-4 last:border-0">
            <Skeleton className="h-6 w-9" />
            <Skeleton className="size-8 rounded-md" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function RankedList({
  jobs,
  now,
  board,
  onSave,
  onHide,
}: {
  jobs: RankedJob[];
  now: Date;
  board: Map<string, BoardState>;
  onSave: (job: RankedJob) => void;
  onHide: (job: RankedJob) => void;
}) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const shown = jobs.slice(0, limit);
  const remaining = jobs.length - shown.length;

  return (
    <div className="flex flex-col gap-3">
      <ol aria-label="Matched postings" className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface shadow-card">
        {shown.map((job) => (
          <JobRow
            key={job.id}
            job={job}
            now={now}
            boardState={board.get(urlKey(job.url) ?? "") ?? "none"}
            onSave={onSave}
            onHide={onHide}
          />
        ))}
      </ol>
      {remaining > 0 && (
        <div className="flex justify-center">
          <Button onClick={() => setLimit((n) => n + PAGE_SIZE)}>
            <ChevronDown /> Show more
            <span className="text-ink-muted tabular">({remaining} left)</span>
          </Button>
        </div>
      )}
    </div>
  );
}

export function Results({ profile }: { profile: Profile }) {
  const [now] = useState(() => new Date());
  const router = useRouter();
  const { basePath } = useRepo();
  const { discoverQuery, setDiscoverQuery } = useAppState();
  const jobsQuery = useJobs();
  const apps = useApplications();
  const create = useCreateApplication();
  const dismiss = useDismissJob();
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [editing, setEditing] = useState(false);

  const jobs = jobsQuery.data?.jobs;
  const ranked = useMemo(() => (jobs ? (rankJobs(jobs, profile) as RankedJob[]) : []), [jobs, profile]);
  const visible = useMemo(
    () =>
      ranked.filter(
        (job) =>
          (filters.level === "ALL" || job.level === filters.level) &&
          (filters.country === "ANY" || job.country === filters.country) &&
          (!filters.strongOnly || job.match.score >= STRONG_MATCH) &&
          matchesQuery(job, discoverQuery.trim()),
      ),
    [ranked, filters, discoverQuery],
  );
  const board = useMemo(() => boardIndex(apps.data), [apps.data]);

  const { mutate: createApp } = create;
  const onSave = useCallback(
    (job: RankedJob) => {
      createApp(
        {
          company: job.company.slice(0, 120),
          role: job.title.slice(0, 160),
          url: safeHttpUrl(job.url),
          location: job.location?.slice(0, 120) ?? null,
          workMode: job.workMode,
          status: "SAVED",
        },
        {
          onSuccess: () =>
            toast.success("Saved to your board", {
              description: `${job.title} · ${job.company}`,
              action: { label: "View board", onClick: () => router.push(basePath) },
            }),
        },
      );
    },
    [createApp, router, basePath],
  );

  const { mutate: dismissJob } = dismiss;
  const onHide = useCallback((job: RankedJob) => dismissJob({ job }), [dismissJob]);

  const filtered = filters.level !== "ALL" || filters.country !== "ANY" || filters.strongOnly || discoverQuery.trim() !== "";
  const clearAll = () => {
    setFilters(NO_FILTERS);
    setDiscoverQuery("");
  };
  const listKey = `${filters.level}|${filters.country}|${filters.strongOnly}|${discoverQuery.trim()}`;
  const total = jobs?.length ?? 0;
  const strongCount = ranked.filter((j) => j.match.score >= STRONG_MATCH).length;

  if (jobsQuery.isPending) return <ResultsSkeleton />;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[17px] font-semibold tracking-tight text-ink tabular">
            {jobsQuery.isError ? "Your matches" : `${total} ${total === 1 ? "posting" : "postings"} ranked for you`}
          </h2>
          <p className="mt-0.5 text-[13px] text-ink-muted">
            {jobsQuery.data ? freshnessLine(jobsQuery.data.refreshedAt, total, now) : null}
            {jobsQuery.data && total > 0 && strongCount > 0 && (
              <span className="tabular">
                {" · "}
                {strongCount} strong {strongCount === 1 ? "match" : "matches"}
              </span>
            )}
          </p>
          <p className="mt-1 truncate text-xs text-ink-faint" title={profileSummary(profile)}>
            Based on {profileSummary(profile)}
          </p>
        </div>
        <Button onClick={() => setEditing(true)}>
          <Pencil /> Edit profile
        </Button>
      </div>

      {jobsQuery.isError ? (
        <ErrorState title="Couldn't load postings" error={jobsQuery.error} onRetry={() => jobsQuery.refetch()} className="rounded-lg border border-line bg-surface" />
      ) : total === 0 ? (
        <EmptyState
          icon={<Radar />}
          title="No postings yet"
          description="First listings arrive after the next daily refresh. Your profile is saved, so matches will be waiting here."
          className="rounded-lg border border-dashed border-line-strong"
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filters">
            <Select value={filters.level} onValueChange={(v) => setFilters((f) => ({ ...f, level: v as Filters["level"] }))}>
              <SelectTrigger
                aria-label="Level"
                className={cn("h-7 w-auto min-w-32 text-[13px]", filters.level !== "ALL" && "border-meridian/50 text-meridian-text")}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All levels</SelectItem>
                {JOB_LEVELS.map((level) => (
                  <SelectItem key={level} value={level}>
                    {JOB_LEVEL_LABELS[level]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <ToggleGroup
              type="single"
              value={filters.country}
              onValueChange={(v) => v && setFilters((f) => ({ ...f, country: v as Country }))}
              aria-label="Country"
              className="h-7"
            >
              <ToggleGroupItem value="ANY">Anywhere</ToggleGroupItem>
              <ToggleGroupItem value="CA">Canada</ToggleGroupItem>
              <ToggleGroupItem value="US">US</ToggleGroupItem>
            </ToggleGroup>

            <Button
              size="sm"
              aria-pressed={filters.strongOnly}
              onClick={() => setFilters((f) => ({ ...f, strongOnly: !f.strongOnly }))}
              className={cn(filters.strongOnly && "border-meridian/50 bg-meridian-soft text-meridian-text hover:bg-meridian-soft")}
            >
              <Star className="!size-3.5" />
              Strong matches only
            </Button>

            {filtered && (
              <Button variant="ghost" size="sm" onClick={clearAll}>
                <X className="!size-3.5" /> Clear
              </Button>
            )}

            <p className="ml-auto text-[13px] text-ink-muted tabular" aria-live="polite">
              {filtered ? `${visible.length} of ${total} shown` : `${total} postings`}
            </p>
          </div>

          {visible.length === 0 ? (
            <div className="flex items-center justify-between gap-3 rounded-md border border-dashed border-line-strong px-3 py-2 text-[13px] text-ink-muted">
              <span>No postings match these filters.</span>
              <Button variant="link" size="sm" onClick={clearAll}>
                Clear filters
              </Button>
            </div>
          ) : (
            <RankedList key={listKey} jobs={visible} now={now} board={board} onSave={onSave} onHide={onHide} />
          )}
        </>
      )}

      <ProfileSheet profile={profile} open={editing} onOpenChange={setEditing} />
    </div>
  );
}
