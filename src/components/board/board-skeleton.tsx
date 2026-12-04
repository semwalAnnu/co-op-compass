import { Skeleton } from "@/components/ui/skeleton";

const COUNTS = [4, 3, 2, 1, 2];

export function BoardSkeleton() {
  return (
    <div className="flex gap-3 overflow-hidden" aria-busy="true" aria-label="Loading board">
      {COUNTS.map((n, i) => (
        <div key={i} className="w-[min(19rem,85vw)] shrink-0 rounded-lg border border-line bg-surface-sunken/70 md:w-72">
          <div className="flex h-10 items-center gap-2 px-3">
            <Skeleton className="size-2 rounded-full" />
            <Skeleton className="h-3 w-16" />
          </div>
          <div className="flex flex-col gap-2 px-2 pb-2">
            {Array.from({ length: n }).map((_, j) => (
              <div key={j} className="rounded-md border border-line bg-surface p-2.5">
                <div className="flex gap-2.5">
                  <Skeleton className="size-7" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3 w-4/5" />
                    <Skeleton className="h-2.5 w-1/2" />
                  </div>
                </div>
                <Skeleton className="mt-3 h-2.5 w-2/3" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton() {
  return (
    <div className="rounded-lg border border-line bg-surface" aria-busy="true" aria-label="Loading table">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 border-b border-line px-3 py-2.5 last:border-0">
          <Skeleton className="size-5" />
          <Skeleton className="h-3 w-40" />
          <Skeleton className="h-3 w-24" />
          <Skeleton className="ml-auto h-3 w-16" />
        </div>
      ))}
    </div>
  );
}
