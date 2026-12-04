"use client";

import dynamic from "next/dynamic";
import { CalendarClock, Columns3, Rows3, Search } from "lucide-react";
import { BoardSkeleton } from "@/components/board/board-skeleton";

const PreviewBoard = dynamic(() => import("./preview-board"), { ssr: false, loading: () => <BoardSkeleton /> });

export function PreviewFrame() {
  return (
    <div className="overflow-hidden rounded-xl border border-line-strong bg-canvas shadow-overlay">
      <div className="flex h-11 items-center gap-3 border-b border-line bg-surface px-4" aria-hidden>
        <span className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-line-strong" />
          <span className="size-2.5 rounded-full bg-line-strong" />
          <span className="size-2.5 rounded-full bg-line-strong" />
        </span>
        <span className="text-[13px] font-semibold text-ink">Board</span>
        <span className="ml-4 hidden h-7 w-64 items-center gap-2 rounded-md border border-line bg-canvas px-2 text-xs text-ink-faint sm:flex">
          <Search className="size-3.5" /> Search company, role, notes
        </span>
        <span className="ml-auto hidden items-center gap-1 rounded-md border border-line bg-surface-sunken p-0.5 text-xs md:flex">
          <span className="flex items-center gap-1 rounded-sm bg-surface px-2 py-1 font-medium text-ink shadow-card">
            <Columns3 className="size-3.5" /> Board
          </span>
          <span className="flex items-center gap-1 px-2 py-1 text-ink-muted">
            <Rows3 className="size-3.5" /> Table
          </span>
        </span>
        <span className="hidden items-center gap-1 rounded-md border border-line px-2 py-1 text-xs text-ink-muted md:flex">
          <CalendarClock className="size-3.5" /> Due this week
        </span>
      </div>
      <div className="h-[460px] p-3 sm:h-[520px] sm:p-4">
        <PreviewBoard />
      </div>
    </div>
  );
}
