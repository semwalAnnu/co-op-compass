"use client";

import Link from "next/link";
import { Compass, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { JOB_LEVEL_LABELS } from "@/shared/contract";
import { formatTerm } from "@/shared/matching";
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
import { useDeleteProfile, useProfile } from "@/hooks/use-discover";
import { formatTimestamp } from "@/lib/dates";
import { useRepo } from "@/lib/repo/context";
import { errorMessage } from "@/lib/repo/types";

const SKILL_PREVIEW = 14;

export function DiscoverProfilePanel() {
  const { basePath } = useRepo();
  const { data: profile, isPending, isError, error, refetch } = useProfile();
  const remove = useDeleteProfile();

  if (isPending) return <Skeleton className="h-28 w-full rounded-lg" />;
  if (isError)
    return (
      <div role="alert" className="flex items-center justify-between rounded-lg border border-line bg-danger-soft px-4 py-3 text-[13px] text-danger-text">
        {errorMessage(error)}
        <Button size="sm" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );

  if (!profile) {
    return (
      <div className="rounded-lg border border-line bg-surface p-4 shadow-card">
        <p className="text-[13px] text-ink-soft">You haven&apos;t set up a Discover profile yet.</p>
        <Link href={`${basePath}/discover`} className={`${buttonVariants({ variant: "secondary" })} mt-3`}>
          <Compass /> Set up Discover
        </Link>
      </div>
    );
  }

  const places = [...profile.locations, ...(profile.remoteOk ? ["Remote"] : [])];
  const rows: Array<[string, string]> = [
    ["Looking for", profile.levels.map((l) => JOB_LEVEL_LABELS[l]).join(", ") || "Any level"],
    ["Terms", profile.terms.map(formatTerm).join(", ") || "Any term"],
    ["Locations", places.join(", ") || "Anywhere"],
  ];

  return (
    <div className="rounded-lg border border-line bg-surface p-4 shadow-card">
      <div>
        <p className="text-[13px] font-medium text-ink-soft tabular">
          {profile.skills.length} skill{profile.skills.length === 1 ? "" : "s"}
        </p>
        <ul className="mt-2 flex flex-wrap gap-1" aria-label="Skills">
          {profile.skills.slice(0, SKILL_PREVIEW).map((s) => (
            <li key={s} className="inline-flex h-6 items-center rounded-xs bg-surface-sunken px-1.5 text-xs text-ink-soft">
              {s}
            </li>
          ))}
          {profile.skills.length > SKILL_PREVIEW && (
            <li className="inline-flex h-6 items-center px-1 text-xs text-ink-muted">+{profile.skills.length - SKILL_PREVIEW} more</li>
          )}
        </ul>
      </div>
      <dl className="mt-4 grid grid-cols-[7rem_1fr] gap-x-3 gap-y-1.5 text-[13px]">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-ink-muted">{k}</dt>
            <dd className="text-ink">{v}</dd>
          </div>
        ))}
        <dt className="text-ink-muted">Last updated</dt>
        <dd className="text-ink tabular">{formatTimestamp(profile.updatedAt)}</dd>
      </dl>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={`${basePath}/discover`} className={buttonVariants({ variant: "secondary" })}>
          <Compass /> Open Discover
        </Link>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="danger-ghost" disabled={remove.isPending}>
              <Trash2 /> Delete profile
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogTitle>Delete your Discover profile?</AlertDialogTitle>
            <AlertDialogDescription>
              Your saved skills and preferences are removed. Applications on your board stay as they are.
            </AlertDialogDescription>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={() => remove.mutate(undefined, { onSuccess: () => toast.success("Discover profile deleted") })}>
                Delete profile
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
