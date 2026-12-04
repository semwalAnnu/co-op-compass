import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("size-6", className)}>
      <rect width="24" height="24" rx="6" className="fill-ink" />
      <path d="M12 4.5 14.6 12 12 19.5 9.4 12Z" className="fill-canvas opacity-35" />
      <path d="M12 4.5 14.6 12H9.4Z" className="fill-meridian" />
      <circle cx="12" cy="12" r="1.3" className="fill-canvas" />
    </svg>
  );
}

export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-semibold tracking-tight text-ink", className)}>
      <LogoMark />
      {!compact && <span className="text-[15px]">Co-op Compass</span>}
    </span>
  );
}
