import SkeletonCard from "./SkeletonCard";

export default function SkeletonColumn() {
  return (
    <div className="flex flex-col rounded-xl border border-border/40 bg-card/30 backdrop-blur-sm">
      <div className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-2 h-2 rounded-full bg-secondary/60 animate-pulse" />
          <div className="h-3.5 bg-secondary/60 rounded w-20 animate-pulse" />
        </div>
        <div className="h-3 bg-secondary/40 rounded w-4 animate-pulse" />
      </div>
      <div className="px-3 pb-3 space-y-2.5">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </div>
  );
}
