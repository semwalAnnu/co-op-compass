"use client";

import Link from "next/link";
import { FlaskConical } from "lucide-react";

export function DemoBanner() {
  return (
    <div
      role="note"
      className="flex min-h-9 shrink-0 flex-wrap items-center justify-center gap-x-2 gap-y-0.5 border-b border-line bg-meridian-soft px-3 py-1.5 text-center text-[12.5px] text-meridian-text sm:text-[13px]"
    >
      <FlaskConical className="size-3.5 shrink-0" aria-hidden />
      <span>Demo — data stays in your browser · </span>
      <Link href="/sign-up" className="shrink-0 font-semibold underline underline-offset-2 hover:no-underline">
        Sign up to save
      </Link>
    </div>
  );
}
