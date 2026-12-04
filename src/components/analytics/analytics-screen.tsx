"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BarChart3 } from "lucide-react";
import type { Application, StatusEvent } from "@/shared/contract";
import { useAppState } from "@/components/app/app-state";
import { CompanyLogo } from "@/components/application/company-logo";
import { DeadlineChip } from "@/components/board/deadline-chip";
import { EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusDot } from "@/components/ui/status-badge";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useAllEvents, useApplications } from "@/hooks/use-applications";
import {
  computeFunnel,
  computeKpis,
  computeStageDurations,
  computeWeekly,
  RANGE_LABELS,
  rangeStart,
  upcomingDeadlines,
  type Range,
} from "@/lib/analytics";
import { useRepo } from "@/lib/repo/context";
import { STATUS_LABELS, STATUS_STYLES } from "@/lib/statuses";
import { cn } from "@/lib/utils";
import { WeeklyChart } from "./weekly-chart";

function Panel({ title, description, children, className }: { title: string; description?: string; children: React.ReactNode; className?: string }) {
  const id = `panel-${title.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <section aria-labelledby={id} className={cn("rounded-lg border border-line bg-surface p-4 shadow-card", className)}>
      <h2 id={id} className="text-[13px] font-semibold text-ink">
        {title}
      </h2>
      {description && <p className="mt-0.5 text-xs text-ink-muted">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function pct(n: number | null): string {
  return n === null ? "—" : `${Math.round(n * 100)}%`;
}

export function AnalyticsView({
  applications,
  events,
  now = new Date(),
}: {
  applications: Application[];
  events: StatusEvent[];
  now?: Date;
}) {
  const [range, setRange] = useState<Range>("30");
  const { openApplication } = useAppState();
  const { basePath } = useRepo();
  const since = useMemo(() => rangeStart(range, now), [range, now]);
  const kpis = useMemo(() => computeKpis(applications, events, since), [applications, events, since]);
  const funnel = useMemo(() => computeFunnel(applications, events, since), [applications, events, since]);
  const weekly = useMemo(() => computeWeekly(applications, since, now, events), [applications, since, now, events]);
  const stages = useMemo(() => computeStageDurations(applications, events, since, now), [applications, events, since, now]);
  const deadlines = useMemo(() => upcomingDeadlines(applications, now), [applications, now]);
  const maxFunnel = Math.max(1, ...funnel.map((f) => f.count));
  const maxStage = Math.max(1, ...stages.map((s) => s.avgDays ?? 0));

  const tiles = [
    { label: "Tracked", value: String(kpis.total), hint: "Added in this period" },
    { label: "Applied", value: String(kpis.applied), hint: "Sent an application" },
    { label: "Response rate", value: pct(kpis.responseRate), hint: `${kpis.responded} reached an interview` },
    { label: "Offers", value: String(kpis.offers), hint: kpis.offers === 1 ? "Offer received" : "Offers received" },
  ];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-muted">
          {RANGE_LABELS[range]}. Counts include applications added in the period.
        </p>
        <ToggleGroup type="single" value={range} onValueChange={(v) => v && setRange(v as Range)} aria-label="Date range">
          <ToggleGroupItem value="7">7d</ToggleGroupItem>
          <ToggleGroupItem value="30">30d</ToggleGroupItem>
          <ToggleGroupItem value="90">90d</ToggleGroupItem>
          <ToggleGroupItem value="all">All</ToggleGroupItem>
        </ToggleGroup>
      </div>

      <dl className="grid grid-cols-2 overflow-hidden rounded-lg border border-line bg-surface shadow-card lg:grid-cols-4">
        {tiles.map((t, i) => (
          <div
            key={t.label}
            className={cn(
              "flex flex-col gap-1 p-4",
              i % 2 === 1 && "border-l border-line",
              i >= 2 && "border-t border-line lg:border-t-0",
              i === 2 && "lg:border-l",
            )}
          >
            <dt className="text-xs font-medium text-ink-muted">{t.label}</dt>
            <dd className="font-mono text-[28px] font-medium leading-none tracking-tight text-ink tabular">{t.value}</dd>
            <dd className="text-xs text-ink-faint">{t.hint}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-4 lg:grid-cols-5">
        <Panel title="Pipeline" description="How many applications reached each stage" className="lg:col-span-2">
          <ol className="flex flex-col gap-3">
            {funnel.map((step) => (
              <li key={step.status}>
                <div className="mb-1 flex items-baseline justify-between text-[13px]">
                  <span className="flex items-center gap-2 text-ink">
                    <StatusDot status={step.status} />
                    {STATUS_LABELS[step.status]}
                  </span>
                  <span className="font-mono text-xs text-ink-muted tabular">
                    {step.count}
                    {step.rate !== null && <span className="text-ink-faint"> · {pct(step.rate)} of previous</span>}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-surface-sunken">
                  <div
                    className={cn("h-full rounded-full transition-[width] duration-300", STATUS_STYLES[step.status].bar)}
                    style={{ width: `${(step.count / maxFunnel) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel title="Applications per week" description="By the date you applied" className="lg:col-span-3">
          <WeeklyChart data={weekly} />
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Panel title="Average days per stage" description="Time spent before moving on, including cards still there" className="lg:col-span-2">
          <ul className="flex flex-col gap-3">
            {stages.map((s) => (
              <li key={s.status} className="grid grid-cols-[6rem_1fr_3.5rem] items-center gap-3 text-[13px]">
                <span className="flex items-center gap-2 text-ink">
                  <StatusDot status={s.status} />
                  {STATUS_LABELS[s.status]}
                </span>
                <div className="h-2 overflow-hidden rounded-full bg-surface-sunken">
                  <div
                    className={cn("h-full rounded-full", STATUS_STYLES[s.status].bar)}
                    style={{ width: `${((s.avgDays ?? 0) / maxStage) * 100}%` }}
                  />
                </div>
                <span className="text-right font-mono text-xs text-ink-muted tabular">
                  {s.avgDays === null ? "—" : `${s.avgDays.toFixed(1)}d`}
                </span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Upcoming deadlines" description="Saved and applied postings that close soon" className="lg:col-span-3">
          {deadlines.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-ink-muted">
              No open deadlines. Add one from an application&apos;s details to see it here.
            </p>
          ) : (
            <ul className="-mx-2 flex flex-col">
              {deadlines.map((a) => (
                <li key={a.id}>
                  <Link
                    href={basePath}
                    onClick={() => openApplication(a.id)}
                    className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-surface-sunken"
                  >
                    <CompanyLogo company={a.company} src={a.companyLogo} size="sm" />
                    <span className="min-w-0 flex-1 truncate text-[13px]">
                      <span className="font-medium text-ink">{a.company}</span>
                      <span className="text-ink-muted"> {a.role}</span>
                    </span>
                    <DeadlineChip deadline={a.deadline as string} now={now} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

function AnalyticsSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4" aria-busy="true" aria-label="Loading analytics">
      <Skeleton className="ml-auto h-8 w-48" />
      <Skeleton className="h-24 w-full rounded-lg" />
      <div className="grid gap-4 lg:grid-cols-5">
        <Skeleton className="h-64 rounded-lg lg:col-span-2" />
        <Skeleton className="h-64 rounded-lg lg:col-span-3" />
      </div>
    </div>
  );
}

export function AnalyticsScreen() {
  const apps = useApplications();
  const events = useAllEvents();
  const { openQuickAdd } = useAppState();
  const [now] = useState(() => new Date());

  if (apps.isPending || events.isPending) return <AnalyticsSkeleton />;
  if (apps.isError || events.isError) {
    return (
      <ErrorState
        title="Couldn't load analytics"
        error={apps.error ?? events.error}
        onRetry={() => {
          void apps.refetch();
          void events.refetch();
        }}
      />
    );
  }
  if (apps.data.length === 0) {
    return (
      <EmptyState
        icon={<BarChart3 />}
        title="Nothing to measure yet"
        description="Analytics fill in as you add applications and move them through stages."
        actions={
          <Button variant="primary" onClick={() => openQuickAdd()}>
            Add your first application
          </Button>
        }
      />
    );
  }
  return <AnalyticsView applications={apps.data} events={events.data} now={now} />;
}
