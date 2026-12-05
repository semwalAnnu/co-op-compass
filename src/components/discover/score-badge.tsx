import { cn } from "@/lib/utils";
import { scoreBand, type ScoreBand } from "./format";

const BAND_STYLES: Record<ScoreBand, string> = {
  strong: "border-meridian/30 bg-meridian-soft text-meridian-text",
  fair: "border-line bg-surface-sunken text-ink-soft",
  weak: "border-dashed border-line-strong bg-transparent text-ink-faint",
};

const BAND_LABELS: Record<ScoreBand, string> = {
  strong: "strong match",
  fair: "fair match",
  weak: "weak match",
};

export function ScoreBadge({ score, className }: { score: number; className?: string }) {
  const band = scoreBand(score);
  return (
    <span
      title={`Match score ${score} of 100`}
      className={cn(
        "inline-flex h-6 min-w-9 items-center justify-center rounded-xs border px-1.5 font-mono text-xs font-medium tabular",
        BAND_STYLES[band],
        className,
      )}
    >
      <span aria-hidden>{score}</span>
      <span className="sr-only">
        Match score {score} of 100, {BAND_LABELS[band]}
      </span>
    </span>
  );
}
