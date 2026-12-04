import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Meridians } from "@/components/landing/meridians";
import { StatusDot } from "@/components/ui/status-badge";
import type { Status } from "@/shared/contract";

const SNAPSHOT: { status: Status; label: string; count: number }[] = [
  { status: "SAVED", label: "Saved", count: 7 },
  { status: "APPLIED", label: "Applied", count: 9 },
  { status: "INTERVIEW", label: "Interview", count: 4 },
  { status: "OFFER", label: "Offer", count: 2 },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="relative hidden overflow-hidden border-r border-line bg-surface-sunken lg:flex lg:flex-col">
        <Meridians className="pointer-events-none absolute -bottom-64 -left-40 size-[720px] opacity-70" />
        <div className="relative flex flex-1 flex-col p-10">
          <Link href="/" aria-label="Co-op Compass home" className="self-start rounded-sm">
            <Logo />
          </Link>
          <div className="mt-auto max-w-sm">
            <h2 className="text-2xl font-semibold leading-tight tracking-[-0.03em] text-ink">
              Know where every application stands.
            </h2>
            <ul className="mt-6 divide-y divide-line rounded-lg border border-line bg-surface shadow-card">
              {SNAPSHOT.map((s) => (
                <li key={s.status} className="flex items-center gap-2.5 px-4 py-2.5 text-[13px]">
                  <StatusDot status={s.status} />
                  <span className="text-ink">{s.label}</span>
                  <span className="ml-auto font-mono text-xs text-ink-muted tabular">{s.count}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[13px] text-ink-muted">A typical mid-season board.</p>
          </div>
        </div>
      </aside>
      <main className="flex flex-col">
        <div className="flex h-14 items-center justify-between px-5 lg:justify-end">
          <Link href="/" aria-label="Co-op Compass home" className="rounded-sm lg:hidden">
            <Logo />
          </Link>
          <Link href="/demo" className="text-[13px] text-ink-muted hover:text-ink">
            Try the demo first
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 pb-16">{children}</div>
      </main>
    </div>
  );
}
