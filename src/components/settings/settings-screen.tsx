"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { Braces, FileSpreadsheet, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useApplications } from "@/hooks/use-applications";
import { downloadFile, toCSV, toJSON } from "@/lib/export";
import { useRepo } from "@/lib/repo/context";
import { errorMessage } from "@/lib/repo/types";
import { DiscoverProfilePanel } from "./discover-profile-panel";

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 border-b border-line py-8 first:pt-0 last:border-0 md:grid-cols-[16rem_1fr] md:gap-10">
      <div>
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        <p className="mt-1 text-[13px] text-ink-muted">{description}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function ExportPanel() {
  const { data, isPending, isError, error, refetch } = useApplications();
  const stamp = new Date().toISOString().slice(0, 10);

  if (isPending) return <Skeleton className="h-20 w-full rounded-lg" />;
  if (isError)
    return (
      <div role="alert" className="flex items-center justify-between rounded-lg border border-line bg-danger-soft px-4 py-3 text-[13px] text-danger-text">
        {errorMessage(error)}
        <Button size="sm" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );

  const count = data.length;
  return (
    <div className="rounded-lg border border-line bg-surface p-4 shadow-card">
      <p className="text-[13px] text-ink-soft">
        {count === 0 ? "You have no applications to export yet." : `${count} application${count === 1 ? "" : "s"}, including notes and dates.`}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          disabled={count === 0}
          onClick={() => {
            downloadFile(`co-op-compass-${stamp}.csv`, toCSV(data), "text/csv;charset=utf-8");
            toast.success("Exported CSV");
          }}
        >
          <FileSpreadsheet /> Export CSV
        </Button>
        <Button
          disabled={count === 0}
          onClick={() => {
            downloadFile(`co-op-compass-${stamp}.json`, toJSON(data), "application/json");
            toast.success("Exported JSON");
          }}
        >
          <Braces /> Export JSON
        </Button>
      </div>
    </div>
  );
}

function DemoReset() {
  const { resetDemo } = useRepo();
  const qc = useQueryClient();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button>
          <RotateCcw /> Reset sample data
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>Reset the demo?</AlertDialogTitle>
        <AlertDialogDescription>Your changes in the demo are replaced with the original sample applications.</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={async () => {
              await resetDemo?.();
              await qc.invalidateQueries();
              toast.success("Sample data restored");
            }}
          >
            Reset sample data
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function SettingsScreen({ account }: { account?: ReactNode }) {
  const { mode } = useRepo();
  return (
    <div className="mx-auto w-full max-w-5xl">
      <Section title="Export" description="Download everything you've tracked. CSV opens in any spreadsheet; JSON keeps every field.">
        <ExportPanel />
      </Section>
      <Section
        title="Discover profile"
        description="The skills and preferences used to rank postings. Your resume itself is never stored."
      >
        <DiscoverProfilePanel />
      </Section>
      {mode === "demo" ? (
        <>
          <Section title="Sample data" description="The demo keeps its data in this browser only. Reset it whenever you like.">
            <DemoReset />
          </Section>
          <Section title="Account" description="Create a free account to keep your applications across devices.">
            <div className="rounded-lg border border-line bg-surface p-4 shadow-card">
              <p className="text-[13px] text-ink-soft">The demo is a sandbox. Your real board starts empty and syncs wherever you sign in.</p>
              <div className="mt-3 flex gap-2">
                <Link href="/sign-up" className={buttonVariants({ variant: "primary" })}>
                  Create account
                </Link>
                <Link href="/sign-in" className={buttonVariants({ variant: "secondary" })}>
                  Sign in
                </Link>
              </div>
            </div>
          </Section>
        </>
      ) : (
        <Section title="Account" description="Profile, email addresses, connected accounts and security.">
          {account}
        </Section>
      )}
    </div>
  );
}
