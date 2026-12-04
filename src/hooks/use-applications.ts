"use client";

import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type {
  Application,
  BatchCreateInput,
  CreateApplicationInput,
  MoveApplicationInput,
  UpdateApplicationInput,
} from "@/shared/contract";
import { collides, positionAtEnd, positionBetween } from "@/lib/position";
import { useRepo } from "@/lib/repo/context";
import { errorMessage } from "@/lib/repo/types";

export const keys = {
  applications: (scope: string) => ["applications", scope] as const,
  events: (scope: string, id: string) => ["events", scope, id] as const,
  allEvents: (scope: string) => ["all-events", scope] as const,
  mutations: (scope: string) => ["applications", scope] as const,
  mutation: (scope: string, op: string) => ["applications", scope, op] as const,
};

type Ctx = { previous?: Application; tempId?: string };

function setApps(qc: QueryClient, scope: string, fn: (apps: Application[]) => Application[]) {
  qc.setQueryData<Application[]>(keys.applications(scope), (old) => fn(old ?? []));
}

function findApp(qc: QueryClient, scope: string, id: string): Application | undefined {
  return qc.getQueryData<Application[]>(keys.applications(scope))?.find((a) => a.id === id);
}

function variablesId(variables: unknown): string | undefined {
  if (typeof variables === "string") return variables;
  if (variables && typeof variables === "object" && "id" in variables) return String((variables as { id: unknown }).id);
  return undefined;
}

/** Pending mutations touching this application, including the one whose callback is running. */
function pendingFor(qc: QueryClient, scope: string, id: string, op?: string): number {
  return qc
    .getMutationCache()
    .findAll({ mutationKey: op ? keys.mutation(scope, op) : keys.mutations(scope), status: "pending" })
    .filter((m) => variablesId(m.state.variables) === id).length;
}

function restoreRow(qc: QueryClient, scope: string, id: string, previous: Application | undefined) {
  if (pendingFor(qc, scope, id) > 1) return;
  setApps(qc, scope, (apps) => {
    if (!previous) return apps.filter((a) => a.id !== id);
    return apps.some((a) => a.id === id) ? apps.map((a) => (a.id === id ? previous : a)) : [...apps, previous];
  });
}

function settle(qc: QueryClient, scope: string) {
  if (qc.isMutating({ mutationKey: keys.mutations(scope) }) === 1) {
    return qc.invalidateQueries({ queryKey: keys.applications(scope) });
  }
}

function invalidateEvents(qc: QueryClient, scope: string, id?: string) {
  void qc.invalidateQueries({ queryKey: keys.allEvents(scope) });
  if (id) void qc.invalidateQueries({ queryKey: keys.events(scope, id) });
}

export function useApplications() {
  const { repo, scope, ready } = useRepo();
  return useQuery({ queryKey: keys.applications(scope), queryFn: () => repo.list(), enabled: ready });
}

export function useApplicationEvents(id: string | null) {
  const { repo, scope, ready } = useRepo();
  return useQuery({
    queryKey: keys.events(scope, id ?? ""),
    queryFn: () => repo.events(id as string),
    enabled: ready && !!id && !id.startsWith("temp-"),
  });
}

export function useAllEvents() {
  const { repo, scope, ready } = useRepo();
  return useQuery({ queryKey: keys.allEvents(scope), queryFn: () => repo.allEvents(), enabled: ready });
}

export function useCreateApplication() {
  const { repo, scope } = useRepo();
  const qc = useQueryClient();
  return useMutation<Application, Error, CreateApplicationInput, Ctx>({
    mutationKey: keys.mutation(scope, "create"),
    mutationFn: (input) => repo.create(input),
    onMutate: async (input) => {
      await qc.cancelQueries({ queryKey: keys.applications(scope) });
      const tempId = `temp-${crypto.randomUUID()}`;
      const at = new Date().toISOString();
      const status = input.status ?? "SAVED";
      setApps(qc, scope, (apps) => [
        ...apps,
        {
          id: tempId,
          company: input.company,
          role: input.role,
          url: input.url ?? null,
          location: input.location ?? null,
          workMode: input.workMode ?? null,
          status,
          position: positionAtEnd(apps.filter((a) => a.status === status).map((a) => a.position)),
          deadline: input.deadline ?? null,
          appliedAt: status === "APPLIED" ? at : null,
          salary: input.salary ?? null,
          notes: input.notes ?? null,
          companyLogo: input.companyLogo ?? null,
          createdAt: at,
          updatedAt: at,
          statusChangedAt: at,
        },
      ]);
      return { tempId };
    },
    onError: (error, _input, ctx) => {
      if (ctx?.tempId) setApps(qc, scope, (apps) => apps.filter((a) => a.id !== ctx.tempId));
      toast.error("Couldn't add application", { description: errorMessage(error) });
    },
    onSuccess: (created, _input, ctx) => {
      setApps(qc, scope, (apps) => apps.map((a) => (a.id === ctx?.tempId ? created : a)));
      invalidateEvents(qc, scope);
    },
    onSettled: () => settle(qc, scope),
  });
}

export function useCreateBatch() {
  const { repo, scope } = useRepo();
  const qc = useQueryClient();
  return useMutation({
    mutationKey: keys.mutation(scope, "batch"),
    mutationFn: (input: BatchCreateInput) => repo.createBatch(input),
    onSuccess: (created) => {
      setApps(qc, scope, (apps) => [...apps, ...created]);
      invalidateEvents(qc, scope);
    },
    onError: (error) => toast.error("Import failed", { description: errorMessage(error) }),
    onSettled: () => settle(qc, scope),
  });
}

export function useUpdateApplication() {
  const { repo, scope } = useRepo();
  const qc = useQueryClient();
  return useMutation<Application, Error, { id: string; input: UpdateApplicationInput }, Ctx>({
    mutationKey: keys.mutation(scope, "update"),
    mutationFn: ({ id, input }) => repo.update(id, input),
    onMutate: async ({ id, input }) => {
      await qc.cancelQueries({ queryKey: keys.applications(scope) });
      const previous = findApp(qc, scope, id);
      setApps(qc, scope, (apps) =>
        apps.map((a) => (a.id === id ? ({ ...a, ...input, updatedAt: new Date().toISOString() } as Application) : a)),
      );
      return { previous };
    },
    onError: (error, { id }, ctx) => {
      restoreRow(qc, scope, id, ctx?.previous);
      toast.error("Couldn't save changes", { description: errorMessage(error) });
    },
    onSuccess: (updated) => {
      if (pendingFor(qc, scope, updated.id, "update") > 1) return;
      setApps(qc, scope, (apps) => apps.map((a) => (a.id === updated.id ? updated : a)));
    },
    onSettled: () => settle(qc, scope),
  });
}

type MoveVars = { id: string; input: MoveApplicationInput; neighbors?: { before?: string; after?: string } };

export function useMoveApplication() {
  const { repo, scope } = useRepo();
  const qc = useQueryClient();
  return useMutation<Application, Error, MoveVars, Ctx>({
    mutationKey: keys.mutation(scope, "move"),
    mutationFn: async ({ id, input, neighbors }) => {
      const column = (qc.getQueryData<Application[]>(keys.applications(scope)) ?? []).filter(
        (a) => a.status === input.status && a.id !== id,
      );
      if (!collides(column, input.position)) return repo.move(id, input);
      const renumbered = (await repo.rebalance(input.status)).filter((a) => a.id !== id);
      const pos = (key?: string) => renumbered.find((a) => a.id === key)?.position;
      const before = pos(neighbors?.before);
      const after = pos(neighbors?.after);
      const position =
        before === undefined && after === undefined
          ? positionAtEnd(renumbered.map((a) => a.position))
          : positionBetween(before, after);
      return repo.move(id, { status: input.status, position });
    },
    onMutate: async ({ id, input }) => {
      await qc.cancelQueries({ queryKey: keys.applications(scope) });
      const previous = findApp(qc, scope, id);
      const at = new Date().toISOString();
      setApps(qc, scope, (apps) =>
        apps.map((a) => {
          if (a.id !== id) return a;
          const changed = a.status !== input.status;
          return {
            ...a,
            status: input.status,
            position: input.position,
            statusChangedAt: changed ? at : a.statusChangedAt,
            appliedAt: changed && input.status === "APPLIED" && !a.appliedAt ? at : a.appliedAt,
          };
        }),
      );
      return { previous };
    },
    onError: (error, { id }, ctx) => {
      restoreRow(qc, scope, id, ctx?.previous);
      toast.error("Couldn't move application", { description: errorMessage(error) });
    },
    onSuccess: (moved) => {
      if (pendingFor(qc, scope, moved.id) === 1) {
        setApps(qc, scope, (apps) => apps.map((a) => (a.id === moved.id ? moved : a)));
      }
      invalidateEvents(qc, scope, moved.id);
    },
    onSettled: () => settle(qc, scope),
  });
}

export function useDeleteApplication() {
  const { repo, scope } = useRepo();
  const qc = useQueryClient();
  return useMutation<void, Error, string, Ctx>({
    mutationKey: keys.mutation(scope, "delete"),
    mutationFn: (id) => repo.remove(id),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: keys.applications(scope) });
      const previous = findApp(qc, scope, id);
      setApps(qc, scope, (apps) => apps.filter((a) => a.id !== id));
      return { previous };
    },
    onError: (error, id, ctx) => {
      if (ctx?.previous) restoreRow(qc, scope, id, ctx.previous);
      toast.error("Couldn't delete application", { description: errorMessage(error) });
    },
    onSuccess: (_data, id) => {
      qc.removeQueries({ queryKey: keys.events(scope, id) });
      void qc.invalidateQueries({ queryKey: keys.allEvents(scope) });
    },
    onSettled: () => settle(qc, scope),
  });
}

export function useExtract() {
  const { repo, scope } = useRepo();
  return useMutation({ mutationKey: ["extract", scope], mutationFn: (urls: string[]) => repo.extract(urls) });
}
