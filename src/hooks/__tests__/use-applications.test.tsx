import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { Application, MoveApplicationInput, UpdateApplicationInput } from "@/shared/contract";
import { keys, useApplications, useCreateApplication, useMoveApplication, useUpdateApplication } from "@/hooks/use-applications";
import { RepoContextProvider } from "@/lib/repo/context";
import { createDemoRepo, type DemoRepo } from "@/lib/repo/demo-repo";
import { ApiError } from "@/lib/repo/types";
import { makeApp } from "@/lib/__tests__/fixtures";

const SCOPE = "test";

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function memory() {
  const map = new Map<string, string>();
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k) };
}

function setup(overrides: Partial<DemoRepo> = {}, seed: Application[] = []) {
  const base = createDemoRepo({ storage: memory() });
  const repo = { ...base, ...overrides, list: overrides.list ?? (async () => seed) } as DemoRepo;
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  client.setQueryData(keys.applications(SCOPE), seed);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <RepoContextProvider value={{ repo, mode: "demo", basePath: "/demo", scope: SCOPE, ready: true }}>{children}</RepoContextProvider>
    </QueryClientProvider>
  );
  const apps = () => client.getQueryData<Application[]>(keys.applications(SCOPE)) ?? [];
  return { client, wrapper, apps };
}

const a = makeApp({ id: "a", status: "SAVED", position: 1024 });
const b = makeApp({ id: "b", status: "SAVED", position: 2048 });

describe("move mutations", () => {
  it("keeps the second move's optimistic state when the first one fails", async () => {
    const first = deferred<Application>();
    const second = deferred<Application>();
    const listed = deferred<Application[]>();
    const { wrapper, apps } = setup(
      {
        move: (id: string, input: MoveApplicationInput) => (id === "a" ? first.promise : second.promise.then(() => ({ ...b, ...input }))),
        list: () => listed.promise,
      },
      [a, b],
    );
    const { result } = renderHook(() => ({ moveA: useMoveApplication(), moveB: useMoveApplication() }), { wrapper });

    act(() => {
      result.current.moveA.mutate({ id: "a", input: { status: "APPLIED", position: 1024 } });
      result.current.moveB.mutate({ id: "b", input: { status: "INTERVIEW", position: 1024 } });
    });
    await waitFor(() => expect(apps().find((x) => x.id === "b")?.status).toBe("INTERVIEW"));

    await act(async () => {
      first.reject(new ApiError({ code: "INTERNAL", message: "boom", status: 500 }));
    });
    await waitFor(() => expect(result.current.moveA.isError).toBe(true));

    expect(apps().find((x) => x.id === "a")?.status).toBe("SAVED");
    expect(apps().find((x) => x.id === "b")?.status).toBe("INTERVIEW");

    await act(async () => {
      second.resolve(b);
    });
    await waitFor(() => expect(result.current.moveB.isSuccess).toBe(true));
    expect(apps().find((x) => x.id === "b")?.status).toBe("INTERVIEW");
  });

  it("refetches the list only after the last overlapping mutation settles", async () => {
    let listCalls = 0;
    const first = deferred<Application>();
    const second = deferred<Application>();
    const { wrapper } = setup(
      {
        move: (id: string, input: MoveApplicationInput) =>
          (id === "a" ? first.promise : second.promise).then(() => ({ ...(id === "a" ? a : b), ...input })),
        list: async () => {
          listCalls += 1;
          return [a, b];
        },
      },
      [a, b],
    );
    const { result } = renderHook(() => ({ list: useApplications(), move: useMoveApplication() }), { wrapper });
    const before = listCalls;
    act(() => {
      result.current.move.mutate({ id: "a", input: { status: "APPLIED", position: 1 } });
      result.current.move.mutate({ id: "b", input: { status: "APPLIED", position: 2 } });
    });
    await act(async () => first.resolve(a));
    await new Promise((r) => setTimeout(r, 10));
    expect(listCalls).toBe(before);
    await act(async () => second.resolve(b));
    await waitFor(() => expect(listCalls).toBe(before + 1));
  });
});

describe("update mutations", () => {
  it("doesn't overwrite a newer pending edit with an older server response", async () => {
    const first = deferred<Application>();
    const second = deferred<Application>();
    const { wrapper, apps } = setup(
      {
        update: (_id: string, input: UpdateApplicationInput) =>
          input.notes === "one" ? first.promise : second.promise,
      },
      [a],
    );
    const { result } = renderHook(() => ({ u1: useUpdateApplication(), u2: useUpdateApplication() }), { wrapper });
    act(() => {
      result.current.u1.mutate({ id: "a", input: { notes: "one" } });
      result.current.u2.mutate({ id: "a", input: { notes: "two" } });
    });
    await act(async () => first.resolve({ ...a, notes: "one" }));
    expect(apps()[0].notes).toBe("two");
    await act(async () => second.resolve({ ...a, notes: "two" }));
    expect(apps()[0].notes).toBe("two");
  });
});

describe("create mutations", () => {
  it("removes only the temporary row when a create fails", async () => {
    const pending = deferred<Application>();
    const { wrapper, apps } = setup({ create: () => pending.promise }, [a]);
    const { result } = renderHook(() => useCreateApplication(), { wrapper });
    act(() => result.current.mutate({ company: "Temp", role: "x" }));
    await waitFor(() => expect(apps().some((x) => x.id.startsWith("temp-"))).toBe(true));
    await act(async () => pending.reject(new ApiError({ code: "VALIDATION", message: "bad", status: 400 })));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(apps().map((x) => x.id)).toEqual(["a"]);
  });
});
