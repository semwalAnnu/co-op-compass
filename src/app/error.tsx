"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCw } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-5 text-center">
      <div className="grid size-10 place-items-center rounded-lg bg-danger-soft text-danger-text">
        <AlertTriangle className="size-5" aria-hidden />
      </div>
      <h1 className="mt-4 text-xl font-semibold tracking-tight text-ink">This page hit an error</h1>
      <p className="mt-2 max-w-sm text-sm text-ink-muted">
        Your applications are safe. Try loading the page again, and if it keeps happening, head back home.
      </p>
      {error.digest && <p className="mt-2 font-mono text-xs text-ink-faint">Reference {error.digest}</p>}
      <div className="mt-6 flex gap-2">
        <Button variant="primary" onClick={reset}>
          <RotateCw /> Try again
        </Button>
        <Link href="/" className={buttonVariants({ variant: "secondary" })}>
          Home
        </Link>
      </div>
    </main>
  );
}
