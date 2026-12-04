import type { Status } from "@/shared/contract";
import { STATUS_LABELS, STATUS_STYLES } from "@/lib/statuses";
import { cn } from "@/lib/utils";

export function StatusDot({ status, className }: { status: Status; className?: string }) {
  return <span aria-hidden className={cn("inline-block size-2 shrink-0 rounded-full", STATUS_STYLES[status].dot, className)} />;
}

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  const s = STATUS_STYLES[status];
  return (
    <span className={cn("inline-flex h-5 items-center gap-1.5 rounded-xs px-1.5 text-xs font-medium", s.soft, s.text, className)}>
      <StatusDot status={status} className="size-1.5" />
      {STATUS_LABELS[status]}
    </span>
  );
}
