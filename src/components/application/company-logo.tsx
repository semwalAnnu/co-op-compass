"use client";

import { useState } from "react";
import { cn, monogram, safeHttpUrl } from "@/lib/utils";

const TINTS = [
  "bg-[oklch(0.93_0.03_195)] text-[oklch(0.38_0.07_195)] dark:bg-[oklch(0.3_0.04_195)] dark:text-[oklch(0.85_0.06_195)]",
  "bg-[oklch(0.93_0.03_258)] text-[oklch(0.4_0.1_258)] dark:bg-[oklch(0.3_0.05_258)] dark:text-[oklch(0.85_0.06_258)]",
  "bg-[oklch(0.94_0.035_75)] text-[oklch(0.42_0.08_60)] dark:bg-[oklch(0.31_0.04_70)] dark:text-[oklch(0.87_0.07_80)]",
  "bg-[oklch(0.93_0.03_150)] text-[oklch(0.4_0.08_150)] dark:bg-[oklch(0.3_0.04_150)] dark:text-[oklch(0.85_0.07_150)]",
  "bg-[oklch(0.93_0.02_15)] text-[oklch(0.42_0.08_15)] dark:bg-[oklch(0.3_0.03_15)] dark:text-[oklch(0.85_0.05_15)]",
  "bg-[oklch(0.93_0.008_260)] text-[oklch(0.38_0.02_260)] dark:bg-[oklch(0.3_0.01_260)] dark:text-[oklch(0.86_0.01_260)]",
];

function tintFor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return TINTS[h % TINTS.length];
}

export function CompanyLogo({
  company,
  src,
  size = "md",
  className,
}: {
  company: string;
  src?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const dims = size === "sm" ? "size-5 text-[9px]" : size === "lg" ? "size-10 text-sm" : "size-7 text-[11px]";
  const safeSrc = safeHttpUrl(src);
  if (safeSrc && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={safeSrc}
        alt=""
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={cn("shrink-0 rounded-sm border border-line bg-surface object-contain", dims, className)}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn("grid shrink-0 place-items-center rounded-sm font-semibold tracking-tight", dims, tintFor(company), className)}
    >
      {monogram(company)}
    </span>
  );
}
