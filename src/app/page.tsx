import Link from "next/link";
import { ChartNoAxesColumn, SquareKanban, ScanSearch, type LucideIcon } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { AccountLink, GetStartedLink } from "@/components/landing/auth-links";
import { BoardPreview } from "@/components/landing/board-preview";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const POINTS: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: SquareKanban,
    title: "Track every application",
    body: "Paste a posting link to add it, then move it forward as you hear back.",
  },
  {
    icon: ScanSearch,
    title: "Find matched roles from your resume",
    body: "See fresh co-op and internship postings ranked by your skills. Your resume never leaves your device.",
  },
  {
    icon: ChartNoAxesColumn,
    title: "See where your search stands",
    body: "Response rates and stage times show which applications turn into interviews.",
  },
];

const demoButton = cn(buttonVariants({ variant: "secondary", size: "lg" }), "h-11 px-5");

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-canvas">
      <header>
        <nav aria-label="Main" className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-5 sm:px-8">
          <Link href="/" aria-label="Co-op Compass home" className="rounded-sm">
            <Logo />
          </Link>
          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            <AccountLink />
          </div>
        </nav>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-5 pt-16 sm:px-8 sm:pt-28">
          <div className="landing-rise max-w-2xl">
            <h1 className="text-[clamp(2.25rem,5.2vw,3.75rem)] font-semibold leading-[1.05] tracking-[-0.035em] text-balance text-ink">
              Every co-op application, on one board.
            </h1>
            <p className="mt-5 max-w-[46ch] text-lg leading-relaxed text-ink-muted">
              Track postings, deadlines and interviews in one place, and find roles that match your skills.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <GetStartedLink />
              <Link href="/demo" className={demoButton}>
                Try the demo
              </Link>
            </div>
          </div>

          <BoardPreview className="landing-rise landing-rise-late mt-16 sm:mt-20" />
        </section>

        <section aria-labelledby="what-it-does" className="mx-auto max-w-6xl px-5 py-24 sm:px-8 sm:py-32">
          <h2 id="what-it-does" className="sr-only">
            What it does
          </h2>
          <ul className="grid gap-10 md:grid-cols-3">
            {POINTS.map((p) => (
              <li key={p.title} className="max-w-sm">
                <span className="grid size-9 place-items-center rounded-md border border-line bg-surface shadow-card">
                  <p.icon className="size-[18px] text-meridian-text" strokeWidth={1.75} aria-hidden />
                </span>
                <h3 className="mt-5 text-base font-semibold text-ink">{p.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{p.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="border-t border-line bg-surface-sunken">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 px-5 py-20 sm:px-8 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-2xl font-semibold tracking-[-0.025em] text-balance text-ink sm:text-3xl">
                Start your search with a clear view.
              </h2>
              <p className="mt-2 text-[15px] text-ink-muted">Free to use. The demo needs no account.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <GetStartedLink />
              <Link href="/demo" className={demoButton}>
                Try the demo
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-[13px] text-ink-muted sm:px-8">
          <Logo className="[&>span]:text-[13px]" />
          <p>© Co-op Compass</p>
        </div>
      </footer>
    </div>
  );
}
