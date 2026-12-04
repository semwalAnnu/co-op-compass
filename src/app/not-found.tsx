import Link from "next/link";
import { Compass } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="px-5 py-4">
        <Link href="/" aria-label="Co-op Compass home" className="rounded-sm">
          <Logo />
        </Link>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-5 pb-24 text-center">
        <Compass className="size-8 text-meridian-text" aria-hidden />
        <p className="mt-4 font-mono text-sm text-ink-muted">404</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">This page isn&apos;t on the map</h1>
        <p className="mt-2 max-w-sm text-sm text-ink-muted">The link may be old, or the page has moved. Head back to your board or the home page.</p>
        <div className="mt-6 flex gap-2">
          <Link href="/dashboard" className={buttonVariants({ variant: "primary" })}>
            Go to your board
          </Link>
          <Link href="/" className={buttonVariants({ variant: "secondary" })}>
            Home
          </Link>
        </div>
      </main>
    </div>
  );
}
