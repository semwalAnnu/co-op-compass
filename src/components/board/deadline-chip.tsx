import { AlarmClock, CalendarDays } from "lucide-react";
import { deadlineLabel, deadlineTone } from "@/lib/dates";
import { cn } from "@/lib/utils";

const TONE_CLASS = {
  overdue: "bg-danger-soft text-danger-text",
  urgent: "bg-warning-soft text-warning-text",
  soon: "bg-surface-sunken text-ink-soft",
  later: "bg-surface-sunken text-ink-muted",
};

export function DeadlineChip({ deadline, now, className }: { deadline: string; now?: Date; className?: string }) {
  const tone = deadlineTone(deadline, now);
  const Icon = tone === "overdue" || tone === "urgent" ? AlarmClock : CalendarDays;
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-1 rounded-xs px-1.5 text-[11px] font-medium tabular",
        TONE_CLASS[tone],
        className,
      )}
    >
      <Icon className="size-3" aria-hidden />
      {deadlineLabel(deadline, now)}
    </span>
  );
}
