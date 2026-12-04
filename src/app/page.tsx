import Link from "next/link";
import {
  AlarmClock,
  BarChart3,
  Download,
  FileStack,
  Keyboard,
  Link2,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Meridians } from "@/components/landing/meridians";
import { PreviewFrame } from "@/components/landing/preview-frame";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";

const FEATURES: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: Link2,
    title: "Auto-fill from link",
    body: "Paste a Lever, Greenhouse, Workday or company careers link. The company, role and location come in for you to check.",
  },
  {
    icon: FileStack,
    title: "Import a whole list",
    body: "Drop in up to 50 links from a spreadsheet or job board, review them in one grid, and add the ones you want.",
  },
  {
    icon: AlarmClock,
    title: "Deadlines you can't miss",
    body: "Cards turn amber three days out and red when they're overdue. Filter the board to what's due this week.",
  },
  {
    icon: Keyboard,
    title: "Fast with a keyboard",
    body: "N adds an application, / searches, ⌘K jumps anywhere. Cards move between stages with the arrow keys too.",
  },
  {
    icon: BarChart3,
    title: "See what's working",
    body: "Response rate, a stage-by-stage pipeline, weekly volume and how long applications sit before you hear back.",
  },
  {
    icon: Download,
    title: "Your data, exportable",
    body: "Download everything as CSV or JSON whenever you want. No lock-in, no surprises.",
  },
];

const STEPS = [
  { title: "Save postings as you find them", body: "Paste a link or type it in. Add a deadline and notes from the people you talked to." },
  { title: "Move cards as things happen", body: "Drag from Saved to Applied to Interview. Every move is timestamped, so the history writes itself." },
  { title: "Adjust from real numbers", body: "If two hundred applications brought in three interviews, you'll see it, and know where to change course." },
];

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-canvas">
      <header className="sticky top-0 z-40 border-b border-transparent bg-canvas/80 backdrop-blur supports-[backdrop-filter]:bg-canvas/70">
        <nav aria-label="Main" className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-5">
          <Link href="/" aria-label="Co-op Compass home" className="rounded-sm">
            <Logo />
          </Link>
          <div className="hidden items-center gap-5 text-[13px] text-ink-muted md:flex">
            <a href="#features" className="hover:text-ink">Features</a>
            <a href="#how-it-works" className="hover:text-ink">How it works</a>
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <ThemeToggle />
            <Link href="/sign-in" className={cn(buttonVariants({ variant: "ghost" }), "hidden sm:inline-flex")}>
              Sign in
            </Link>
            <Link href="/demo" className={buttonVariants({ variant: "primary" })}>
              Try the demo
            </Link>
          </div>
        </nav>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <Meridians className="pointer-events-none absolute -right-48 -top-40 size-[760px] opacity-60 [mask-image:radial-gradient(closest-side,black,transparent)] md:-right-24" />
          <div className="relative mx-auto max-w-6xl px-5 pb-14 pt-16 sm:pt-24">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink-muted shadow-card">
              <span className="size-1.5 rounded-full bg-meridian" aria-hidden />
              For co-op and internship seasons
            </p>
            <h1 className="max-w-[15ch] text-[clamp(2.5rem,6.4vw,4.75rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-ink">
              Your whole co-op search on one board.
            </h1>
            <p className="mt-6 max-w-[54ch] text-[17px] leading-relaxed text-ink-soft">
              Co-op Compass keeps every posting, deadline and interview in one place. Paste a link to add it,
              drag it forward as you hear back, and see which applications are actually turning into interviews.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/demo" className={buttonVariants({ variant: "primary", size: "lg" })}>
                Try the demo
              </Link>
              <Link href="/sign-up" className={buttonVariants({ variant: "secondary", size: "lg" })}>
                Create a free account
              </Link>
            </div>
            <p className="mt-3 text-[13px] text-ink-muted">The demo needs no account. Its data stays in your browser.</p>
          </div>

          <div className="relative mx-auto max-w-[1360px] px-3 pb-6 sm:px-5">
            <PreviewFrame />
            <p className="mt-3 text-center text-[13px] text-ink-muted">
              That&apos;s the real board, not a screenshot. Drag a card, or focus one and press <Kbd>Space</Kbd>.
            </p>
          </div>
        </section>

        <section id="features" className="scroll-mt-16 border-t border-line">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 md:grid-cols-[minmax(0,20rem)_1fr] md:gap-16 sm:py-24">
            <div className="md:sticky md:top-24 md:self-start">
              <h2 className="text-3xl font-semibold leading-tight tracking-[-0.03em] text-ink">
                Made for the way a co-op search actually goes.
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-ink-muted">
                Dozens of postings, staggered deadlines, and replies that arrive weeks later. The board keeps up so you
                don&apos;t have to keep a spreadsheet.
              </p>
            </div>
            <ul className="grid gap-x-10 sm:grid-cols-2">
              {FEATURES.map((f) => (
                <li key={f.title} className="border-t border-line py-6">
                  <f.icon className="size-5 text-meridian-text" aria-hidden />
                  <h3 className="mt-3 text-[15px] font-semibold text-ink">{f.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{f.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-16 border-t border-line bg-surface-sunken">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:py-24">
            <h2 className="text-3xl font-semibold tracking-[-0.03em] text-ink">How it works</h2>
            <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
              {STEPS.map((s, i) => (
                <li key={s.title} className="relative">
                  <div className="flex items-center gap-3">
                    <span className="grid size-8 place-items-center rounded-full border border-line-strong bg-surface font-mono text-[13px] font-medium text-ink">
                      {i + 1}
                    </span>
                    {i < STEPS.length - 1 && <span className="hidden h-px flex-1 bg-line-strong md:block" aria-hidden />}
                  </div>
                  <h3 className="mt-5 text-[15px] font-semibold text-ink">{s.title}</h3>
                  <p className="mt-1.5 max-w-[36ch] text-sm leading-relaxed text-ink-muted">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 py-20 sm:py-24 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="max-w-[22ch] text-3xl font-semibold leading-tight tracking-[-0.03em] text-ink sm:text-4xl">
                Start with the demo. Sign up when you want it saved.
              </h2>
              <p className="mt-3 text-[15px] text-ink-muted">Free to use, and your data exports any time.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/demo" className={buttonVariants({ variant: "primary", size: "lg" })}>
                Open the demo
              </Link>
              <Link href="/sign-up" className={buttonVariants({ variant: "secondary", size: "lg" })}>
                Create account
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-[13px] text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <Logo className="[&>span]:text-[13px]" />
          <nav aria-label="Footer" className="flex gap-5">
            <Link href="/demo" className="hover:text-ink">Demo</Link>
            <Link href="/sign-in" className="hover:text-ink">Sign in</Link>
            <Link href="/sign-up" className="hover:text-ink">Sign up</Link>
          </nav>
          <p>© {new Date().getFullYear()} Co-op Compass</p>
        </div>
      </footer>
    </div>
  );
}
