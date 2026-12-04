"use client";

import { useCallback, useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCorners,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { STATUSES, type Application, type Status } from "@/shared/contract";
import { positionForIndex } from "@/lib/position";
import { STATUS_LABELS } from "@/lib/statuses";
import { ApplicationCard } from "./application-card";
import { BoardColumn } from "./board-column";

type Columns = Record<Status, string[]>;

export type MoveNeighbors = { before?: string; after?: string };

export type BoardProps = {
  applications: Application[];
  onMove: (id: string, status: Status, position: number, neighbors: MoveNeighbors) => void;
  onOpen?: (id: string) => void;
  onAdd?: (status: Status) => void;
  now?: Date;
  rejectedCollapsed?: boolean;
  onToggleRejected?: () => void;
  className?: string;
};

function isStatus(id: UniqueIdentifier): id is Status {
  return (STATUSES as readonly string[]).includes(String(id));
}

export function groupColumns(applications: Application[]): Columns {
  const cols = Object.fromEntries(STATUSES.map((s) => [s, [] as Application[]])) as Record<Status, Application[]>;
  for (const app of applications) cols[app.status].push(app);
  return Object.fromEntries(
    STATUSES.map((s) => [s, cols[s].sort((a, b) => a.position - b.position).map((a) => a.id)]),
  ) as Columns;
}

export function Board({
  applications,
  onMove,
  onOpen,
  onAdd,
  now,
  rejectedCollapsed = false,
  onToggleRejected,
  className,
}: BoardProps) {
  const byId = useMemo(() => new Map(applications.map((a) => [a.id, a])), [applications]);
  const baseColumns = useMemo(() => groupColumns(applications), [applications]);
  const [dragColumns, setDragColumns] = useState<Columns | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const columns = dragColumns ?? baseColumns;

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter"] },
    }),
  );

  const findContainer = useCallback(
    (id: UniqueIdentifier, cols: Columns): Status | null => {
      if (isStatus(id)) return id;
      for (const s of STATUSES) if (cols[s].includes(String(id))) return s;
      return null;
    },
    [],
  );

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
    setDragColumns(baseColumns);
  }

  function handleDragOver({ active, over }: DragOverEvent) {
    if (!over || !dragColumns) return;
    const from = findContainer(active.id, dragColumns);
    const to = findContainer(over.id, dragColumns);
    if (!from || !to || from === to) return;
    setDragColumns((prev) => {
      if (!prev) return prev;
      const source = prev[from].filter((id) => id !== active.id);
      const target = [...prev[to]];
      const overIndex = isStatus(over.id) ? target.length : target.indexOf(String(over.id));
      const translated = active.rect.current.translated;
      const below = translated && over.rect ? translated.top > over.rect.top + over.rect.height / 2 : false;
      const insertAt = overIndex < 0 ? target.length : overIndex + (below ? 1 : 0);
      target.splice(insertAt, 0, String(active.id));
      return { ...prev, [from]: source, [to]: target };
    });
  }

  function finish() {
    setActiveId(null);
    setDragColumns(null);
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    const cols = dragColumns;
    const app = byId.get(String(active.id));
    if (!over || !cols || !app) return finish();
    const container = findContainer(active.id, cols);
    if (!container) return finish();

    let order = cols[container];
    const from = order.indexOf(String(active.id));
    if (!isStatus(over.id)) {
      const to = order.indexOf(String(over.id));
      if (to >= 0 && from !== to) order = arrayMove(order, from, to);
    }
    const index = order.indexOf(String(active.id));
    const others = order.filter((id) => id !== active.id).map((id) => byId.get(id) as Application);

    const original = baseColumns[app.status].indexOf(app.id);
    if (container === app.status && index === original) return finish();

    onMove(app.id, container, positionForIndex(others, index), { before: others[index - 1]?.id, after: others[index]?.id });
    finish();
  }

  const name = (id: UniqueIdentifier) => {
    const a = byId.get(String(id));
    return a ? `${a.role} at ${a.company}` : "application";
  };
  const where = (id: UniqueIdentifier) => {
    const cols = dragColumns ?? baseColumns;
    const s = findContainer(id, cols);
    if (!s) return "";
    if (isStatus(id)) return `${STATUS_LABELS[s]} column`;
    return `position ${cols[s].indexOf(String(id)) + 1} of ${cols[s].length} in ${STATUS_LABELS[s]}`;
  };
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${name(active.id)}.`,
    onDragOver: ({ active, over }) => (over ? `${name(active.id)} moved to ${where(over.id)}.` : `${name(active.id)} is not over a column.`),
    onDragEnd: ({ active, over }) => (over ? `Dropped ${name(active.id)} in ${where(over.id)}.` : `Dropped ${name(active.id)}.`),
    onDragCancel: ({ active }) => `Cancelled. ${name(active.id)} returned to where it was.`,
  };

  const active = activeId ? byId.get(activeId) : null;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={finish}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            "Press Enter to open. To move, press Space to pick up, use the arrow keys to change column or order, then press Space again to drop. Press Escape to cancel.",
        },
      }}
    >
      <div className={className}>
        <div className="flex h-full min-h-0 gap-3 overflow-x-auto pb-3 scrollbar-thin snap-x snap-mandatory md:snap-none">
          {STATUSES.map((status) => (
            <BoardColumn
              key={status}
              status={status}
              items={columns[status].map((id) => byId.get(id)).filter((a): a is Application => !!a)}
              activeId={activeId}
              onOpen={onOpen}
              onAdd={onAdd}
              now={now}
              collapsed={status === "REJECTED" && rejectedCollapsed && !activeId}
              onToggleCollapsed={status === "REJECTED" ? onToggleRejected : undefined}
            />
          ))}
        </div>
      </div>
      <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.25, 1, 0.5, 1)" }}>
        {active ? <ApplicationCard application={active} now={now} overlay /> : null}
      </DragOverlay>
    </DndContext>
  );
}
