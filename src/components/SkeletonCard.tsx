export default function SkeletonCard() {
  return (
    <div className="p-3.5 bg-card/60 rounded-lg border border-border/30 animate-pulse">
      <div className="flex items-center gap-2.5 mb-3">
        <div className="h-7 w-7 rounded-md bg-secondary/60" />
        <div className="h-3 bg-secondary/60 rounded w-20" />
      </div>
      <div className="h-4 bg-secondary/60 rounded w-3/4 mb-2" />
      <div className="h-3 bg-secondary/40 rounded w-16 mt-3" />
    </div>
  );
}
