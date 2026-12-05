"use client";

import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Job, JobsResponse, Profile, UpdateProfileInput } from "@/shared/contract";
import { useDiscoverRepo, useRepo } from "@/lib/repo/context";
import { errorMessage } from "@/lib/repo/types";

export const discoverKeys = {
  jobs: (scope: string) => ["jobs", scope] as const,
  profile: (scope: string) => ["profile", scope] as const,
  dismissScope: (scope: string) => `jobs-dismiss:${scope}`,
};

type DismissVars = { job: Job; index?: number };
type DismissCtx = { index: number };

function setJobs(qc: QueryClient, scope: string, fn: (jobs: Job[]) => Job[]) {
  qc.setQueryData<JobsResponse>(discoverKeys.jobs(scope), (old) => (old ? { ...old, jobs: fn(old.jobs) } : old));
}

function removeJob(qc: QueryClient, scope: string, id: string): number {
  const index = qc.getQueryData<JobsResponse>(discoverKeys.jobs(scope))?.jobs.findIndex((j) => j.id === id) ?? -1;
  setJobs(qc, scope, (jobs) => jobs.filter((j) => j.id !== id));
  return index;
}

function insertJob(qc: QueryClient, scope: string, job: Job, index = -1) {
  setJobs(qc, scope, (jobs) => {
    if (jobs.some((j) => j.id === job.id)) return jobs;
    const next = [...jobs];
    next.splice(index < 0 ? next.length : Math.min(index, next.length), 0, job);
    return next;
  });
}

export function useJobs() {
  const repo = useDiscoverRepo();
  const { scope, ready } = useRepo();
  return useQuery({ queryKey: discoverKeys.jobs(scope), queryFn: () => repo.listJobs(), enabled: ready, staleTime: 5 * 60_000 });
}

export function useProfile() {
  const repo = useDiscoverRepo();
  const { scope, ready } = useRepo();
  return useQuery<Profile | null>({ queryKey: discoverKeys.profile(scope), queryFn: async () => (await repo.getProfile()) ?? null, enabled: ready });
}

export function useSaveProfile() {
  const repo = useDiscoverRepo();
  const { scope } = useRepo();
  const qc = useQueryClient();
  return useMutation<Profile, Error, UpdateProfileInput>({
    mutationKey: ["profile", scope, "save"],
    mutationFn: (input) => repo.saveProfile(input),
    onSuccess: (profile) => qc.setQueryData(discoverKeys.profile(scope), profile),
    onError: (error) => toast.error("Couldn't save your profile", { description: errorMessage(error) }),
  });
}

export function useDeleteProfile() {
  const repo = useDiscoverRepo();
  const { scope } = useRepo();
  const qc = useQueryClient();
  return useMutation<void, Error, void>({
    mutationKey: ["profile", scope, "delete"],
    mutationFn: () => repo.deleteProfile(),
    onSuccess: () => qc.setQueryData(discoverKeys.profile(scope), null),
    onError: (error) => toast.error("Couldn't delete your profile", { description: errorMessage(error) }),
  });
}

export function useUndismissJob() {
  const repo = useDiscoverRepo();
  const { scope } = useRepo();
  const qc = useQueryClient();
  return useMutation<void, Error, DismissVars>({
    mutationKey: ["jobs", scope, "undismiss"],
    scope: { id: discoverKeys.dismissScope(scope) },
    mutationFn: ({ job }) => repo.undismiss(job.id),
    onMutate: async ({ job, index }) => {
      await qc.cancelQueries({ queryKey: discoverKeys.jobs(scope) });
      insertJob(qc, scope, job, index);
    },
    onError: (error, { job }) => {
      removeJob(qc, scope, job.id);
      toast.error("Couldn't bring that posting back", { description: errorMessage(error) });
    },
  });
}

// Hides a posting right away and offers an undo. Dismiss and undo share a mutation scope,
// so an undo always reaches the server after the dismiss it reverses.
export function useDismissJob() {
  const repo = useDiscoverRepo();
  const { scope } = useRepo();
  const qc = useQueryClient();
  const undo = useUndismissJob();

  return useMutation<void, Error, DismissVars, DismissCtx>({
    mutationKey: ["jobs", scope, "dismiss"],
    scope: { id: discoverKeys.dismissScope(scope) },
    mutationFn: ({ job }) => repo.dismiss(job.id),
    onMutate: async ({ job }) => {
      await qc.cancelQueries({ queryKey: discoverKeys.jobs(scope) });
      const index = removeJob(qc, scope, job.id);
      toast("Posting hidden", {
        id: `dismiss-${job.id}`,
        description: `${job.title} · ${job.company}`,
        action: { label: "Undo", onClick: () => undo.mutate({ job, index }) },
      });
      return { index };
    },
    onError: (error, { job }, ctx) => {
      insertJob(qc, scope, job, ctx?.index);
      toast.dismiss(`dismiss-${job.id}`);
      toast.error("Couldn't hide that posting", { description: errorMessage(error) });
    },
  });
}
