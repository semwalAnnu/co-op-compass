"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import type { StatusEvent } from "@/shared/contract";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusDot } from "@/components/ui/status-badge";
import { formatTimestamp } from "@/lib/dates";
import { STATUS_LABELS } from "@/lib/statuses";

export function StatusTimeline({ query }: { query: UseQueryResult<StatusEvent[]> }) {
  if (query.isPending && query.fetchStatus !== "idle") {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Loading history">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    );
  }
  if (query.isError) {
    return (
      <div className="flex items-center justify-between rounded-md bg-danger-soft px-3 py-2 text-[13px] text-danger-text" role="alert">
        Couldn&apos;t load history.
        <Button variant="ghost" size="sm" onClick={() => query.refetch()}>
          Retry
        </Button>
      </div>
    );
  }
  const events = [...(query.data ?? [])].sort((a, b) => b.at.localeCompare(a.at));
  if (events.length === 0) {
    return <p className="text-[13px] text-ink-muted">No stage changes yet. Moving the card records it here.</p>;
  }
  return (
    <ol className="relative">
      {events.map((e, i) => (
        <li key={e.id} className="relative flex gap-3 pb-3 last:pb-0">
          {i < events.length - 1 && <span className="absolute left-[3.5px] top-4 h-[calc(100%-0.5rem)] w-px bg-line" aria-hidden />}
          <StatusDot status={e.toStatus} className="mt-1.5" />
          <div className="min-w-0 text-[13px]">
            <p className="text-ink">
              {e.fromStatus === null ? (
                <>Added to <span className="font-medium">{STATUS_LABELS[e.toStatus]}</span></>
              ) : (
                <>
                  Moved from {STATUS_LABELS[e.fromStatus]} to <span className="font-medium">{STATUS_LABELS[e.toStatus]}</span>
                </>
              )}
            </p>
            <p className="text-xs text-ink-faint tabular">{formatTimestamp(e.at)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
