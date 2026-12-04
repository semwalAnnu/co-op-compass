"use client";

import { useMemo } from "react";
import { CalendarClock, ChevronDown, Columns3, FileStack, Inbox, Plus, Rows3, X } from "lucide-react";
import { WORK_MODES, type Status } from "@/shared/contract";
import { useAppState } from "@/components/app/app-state";
import { EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useApplications, useMoveApplication } from "@/hooks/use-applications";
import { useLocalState } from "@/hooks/use-local-state";
import { applyFilters, EMPTY_FILTERS, hasActiveFilters } from "@/lib/filters";
import { useRepo } from "@/lib/repo/context";
import { WORK_MODE_LABELS } from "@/lib/statuses";
import { cn } from "@/lib/utils";
import { Board } from "./board";
import { BoardSkeleton, TableSkeleton } from "./board-skeleton";
import { TableView } from "./table-view";

function Toolbar({ shown, total }: { shown: number; total: number }) {
  const { filters, setFilters, view, setView, setBulkOpen } = useAppState();
  const active = hasActiveFilters(filters);
  const modeLabel =
    filters.workModes.length === 0
      ? "Work mode"
      : filters.workModes.length === 1
        ? WORK_MODE_LABELS[filters.workModes[0]]
        : `${filters.workModes.length} modes`;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <ToggleGroup
        type="single"
        value={view}
        onValueChange={(v) => v && setView(v as "board" | "table")}
        aria-label="View"
      >
        <ToggleGroupItem value="board" aria-label="Board view">
          <Columns3 /> <span className="hidden sm:inline">Board</span>
        </ToggleGroupItem>
        <ToggleGroupItem value="table" aria-label="Table view">
          <Rows3 /> <span className="hidden sm:inline">Table</span>
        </ToggleGroupItem>
      </ToggleGroup>

      <span className="mx-1 hidden h-5 w-px bg-line sm:block" aria-hidden />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="sm" className={cn(filters.workModes.length > 0 && "border-meridian/50 text-meridian-text")}>
            {modeLabel}
            <ChevronDown className="!size-3.5 text-ink-muted" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuLabel>Show work mode</DropdownMenuLabel>
          {WORK_MODES.map((mode) => (
            <DropdownMenuCheckboxItem
              key={mode}
              checked={filters.workModes.includes(mode)}
              onSelect={(e) => e.preventDefault()}
              onCheckedChange={(checked) =>
                setFilters((f) => ({
                  ...f,
                  workModes: checked ? [...f.workModes, mode] : f.workModes.filter((m) => m !== mode),
                }))
              }
            >
              {WORK_MODE_LABELS[mode]}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <Button
        size="sm"
        aria-pressed={filters.dueThisWeek}
        onClick={() => setFilters((f) => ({ ...f, dueThisWeek: !f.dueThisWeek }))}
        className={cn(filters.dueThisWeek && "border-meridian/50 bg-meridian-soft text-meridian-text hover:bg-meridian-soft")}
      >
        <CalendarClock className="!size-3.5" />
        Due this week
      </Button>

      {active && (
        <Button variant="ghost" size="sm" onClick={() => setFilters(EMPTY_FILTERS)}>
          <X className="!size-3.5" /> Clear
        </Button>
      )}

      <p className="ml-auto text-[13px] text-ink-muted tabular" aria-live="polite">
        {active ? `${shown} of ${total} shown` : `${total} ${total === 1 ? "application" : "applications"}`}
      </p>

      <Button size="sm" onClick={() => setBulkOpen(true)}>
        <FileStack className="!size-3.5" />
        Import links
      </Button>
    </div>
  );
}

export function BoardScreen() {
  const { filters, setFilters, view, openApplication, openQuickAdd, setBulkOpen } = useAppState();
  const { mode, resetDemo } = useRepo();
  const query = useApplications();
  const move = useMoveApplication();
  const [rejectedCollapsed, setRejectedCollapsed] = useLocalState("coop-compass:rejected-collapsed", false);

  const all = useMemo(() => query.data ?? [], [query.data]);
  const visible = useMemo(() => applyFilters(all, filters), [all, filters]);

  if (query.isPending) {
    return (
      <div className="flex flex-col gap-4">
        <div className="h-8" />
        {view === "board" ? <BoardSkeleton /> : <TableSkeleton />}
      </div>
    );
  }

  if (query.isError) {
    return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  }

  if (all.length === 0) {
    return (
      <EmptyState
        icon={<Inbox />}
        title="No applications yet"
        description="Add a posting you're interested in, or paste a batch of links to bring in a whole list at once. Press N any time to add one."
        actions={
          <>
            <Button variant="primary" onClick={() => openQuickAdd()}>
              <Plus /> Add application
            </Button>
            <Button onClick={() => setBulkOpen(true)}>
              <FileStack /> Import links
            </Button>
            {mode === "demo" && resetDemo && (
              <Button variant="ghost" onClick={async () => { await resetDemo(); await query.refetch(); }}>
                Restore sample data
              </Button>
            )}
          </>
        }
      />
    );
  }

  const noMatches = visible.length === 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <Toolbar shown={visible.length} total={all.length} />

      {noMatches && (
        <div className="flex items-center justify-between gap-3 rounded-md border border-dashed border-line-strong px-3 py-2 text-[13px] text-ink-muted">
          <span>No applications match these filters.</span>
          <Button variant="link" size="sm" onClick={() => setFilters(EMPTY_FILTERS)}>
            Clear filters
          </Button>
        </div>
      )}

      {view === "board" ? (
        <Board
          className="min-h-0 flex-1 [&>div]:h-full"
          applications={visible}
          onOpen={openApplication}
          onAdd={(status: Status) => openQuickAdd(status)}
          onMove={(id, status, position, neighbors) => move.mutate({ id, input: { status, position }, neighbors })}
          rejectedCollapsed={rejectedCollapsed}
          onToggleRejected={() => setRejectedCollapsed(!rejectedCollapsed)}
        />
      ) : (
        !noMatches && <TableView applications={visible} onOpen={openApplication} />
      )}
    </div>
  );
}
