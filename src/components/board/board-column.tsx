"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronsLeftRight, ChevronsRightLeft, Plus } from "lucide-react";
import type { Application, Status } from "@/shared/contract";
import { StatusDot } from "@/components/ui/status-badge";
import { Tooltip } from "@/components/ui/tooltip";
import { STATUS_HINTS, STATUS_LABELS, STATUS_STYLES } from "@/lib/statuses";
import { cn } from "@/lib/utils";
import { ApplicationCard } from "./application-card";

function SortableCard({
  application,
  onOpen,
  now,
}: {
  application: Application;
  onOpen?: (id: string) => void;
  now?: Date;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: application.id,
    disabled: application.id.startsWith("temp-"),
  });
  return (
    <li>
      <ApplicationCard
        ref={setNodeRef}
        application={application}
        now={now}
        dragging={isDragging}
        style={{ transform: CSS.Translate.toString(transform), transition }}
        {...attributes}
        {...listeners}
        aria-roledescription="draggable application"
        aria-label={`${application.role} at ${application.company}`}
        onClick={() => onOpen?.(application.id)}
        onKeyDown={(e) => {
          listeners?.onKeyDown?.(e);
          if (e.key === "Enter" && !isDragging && !e.defaultPrevented) onOpen?.(application.id);
        }}
        className="cursor-grab touch-manipulation active:cursor-grabbing"
      />
    </li>
  );
}

export function BoardColumn({
  status,
  items,
  activeId,
  onOpen,
  onAdd,
  now,
  collapsed,
  onToggleCollapsed,
}: {
  status: Status;
  items: Application[];
  activeId: string | null;
  onOpen?: (id: string) => void;
  onAdd?: (status: Status) => void;
  now?: Date;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const label = STATUS_LABELS[status];
  const headingId = `column-${status}`;

  if (collapsed) {
    return (
      <section
        ref={setNodeRef}
        aria-labelledby={headingId}
        className="flex w-11 shrink-0 snap-start flex-col items-center rounded-lg border border-line bg-surface-sunken/70 py-2"
      >
        <Tooltip content={`Show ${label}`} side="left">
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-expanded={false}
            className="flex flex-col items-center gap-3 rounded-md px-1.5 py-2 text-ink-muted hover:bg-surface hover:text-ink"
          >
            <ChevronsLeftRight className="size-4" aria-hidden />
            <StatusDot status={status} />
            <span id={headingId} className="text-[13px] font-medium [writing-mode:vertical-rl]">
              {label}
            </span>
            <span className="font-mono text-[11px] tabular">{items.length}</span>
          </button>
        </Tooltip>
      </section>
    );
  }

  return (
    <section
      aria-labelledby={headingId}
      className="flex w-[min(19rem,85vw)] shrink-0 snap-start flex-col rounded-lg border border-line bg-surface-sunken/70 md:w-72"
    >
      <header className="relative flex h-10 items-center gap-2 px-3">
        <span className={cn("absolute inset-x-3 top-0 h-0.5 rounded-b-full", STATUS_STYLES[status].bar)} aria-hidden />
        <StatusDot status={status} />
        <h2 id={headingId} className="text-[13px] font-semibold text-ink">
          {label}
        </h2>
        <span className="font-mono text-[11px] text-ink-muted tabular" aria-label={`${items.length} applications`}>
          {items.length}
        </span>
        <div className="ml-auto flex items-center">
          {onToggleCollapsed && (
            <Tooltip content={`Collapse ${label}`}>
              <button
                type="button"
                onClick={onToggleCollapsed}
                aria-expanded
                aria-label={`Collapse ${label} column`}
                className="rounded-sm p-1 text-ink-faint hover:bg-surface hover:text-ink"
              >
                <ChevronsRightLeft className="size-3.5" />
              </button>
            </Tooltip>
          )}
          {onAdd && (
            <Tooltip content={`Add to ${label}`}>
              <button
                type="button"
                onClick={() => onAdd(status)}
                aria-label={`Add application to ${label}`}
                className="rounded-sm p-1 text-ink-faint hover:bg-surface hover:text-ink"
              >
                <Plus className="size-3.5" />
              </button>
            </Tooltip>
          )}
        </div>
      </header>

      <SortableContext id={status} items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <ul
          ref={setNodeRef}
          className={cn(
            "flex min-h-24 flex-1 flex-col gap-2 overflow-y-auto rounded-b-lg px-2 pb-2 scrollbar-thin transition-colors",
            isOver && activeId && "bg-meridian-soft/50",
          )}
        >
          {items.map((app) => (
            <SortableCard key={app.id} application={app} onOpen={onOpen} now={now} />
          ))}
          {items.length === 0 && (
            <li className="flex flex-1 items-center justify-center rounded-md border border-dashed border-line px-3 py-6 text-center text-xs text-ink-faint">
              {activeId ? `Drop here to move to ${label}` : STATUS_HINTS[status]}
            </li>
          )}
        </ul>
      </SortableContext>
    </section>
  );
}
