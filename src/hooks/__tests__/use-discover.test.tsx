import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { JobsResponse } from "@/shared/contract";
import { discoverKeys, useDismissJob, useProfile, useSaveProfile, useUndismissJob } from "@/hooks/use-discover";
import { DiscoverRepoProvider, RepoContextProvider } from "@/lib/repo/context";
import { createDemoRepo } from "@/lib/repo/demo-repo";
import { createDemoDiscoverRepo } from "@/lib/repo/discover-demo";
import { buildJobFixture } from "@/lib/repo/discover-fixture";
import type { DiscoverRepo } from "@/lib/repo/discover-types";
import { ApiError } from "@/lib/repo/types";

const toastMock = vi.hoisted(() => Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn(), dismiss: vi.fn() }));
vi.mock("sonner", () => ({ toast: toastMock }));

const SCOPE = "test";

function memory() {
  const map = new Map<string, string>();
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k) };
}

function setup(overrides: Partial<DiscoverRepo> = {}) {
  const base = createDemoDiscoverRepo({ storage: memory() });
  const discover = { ...base, ...overrides } as DiscoverRepo;
  const repo = createDemoRepo({ storage: memory() });
  const jobs = buildJobFixture(new Date("2026-12-04T12:00:00Z")).slice(0, 3);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  client.setQueryData<JobsResponse>(discoverKeys.jobs(SCOPE), { jobs, refreshedAt: null });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <RepoContextProvider value={{ repo, mode: "demo", basePath: "/demo", scope: SCOPE, ready: true }}>
        <DiscoverRepoProvider repo={discover}>{children}</DiscoverRepoProvider>
      </RepoContextProvider>
    </QueryClientProvider>
  );
  const ids = () => client.getQueryData<JobsResponse>(discoverKeys.jobs(SCOPE))?.jobs.map((j) => j.id) ?? [];
  return { client, wrapper, jobs, ids };
}

describe("useDismissJob", () => {
  it("removes the posting right away and offers undo", async () => {
    const dismiss = vi.fn(async () => {});
    const { wrapper, jobs, ids } = setup({ dismiss });
    const { result } = renderHook(() => useDismissJob(), { wrapper });

    act(() => result.current.mutate({ job: jobs[1] }));
    await waitFor(() => expect(ids()).toEqual([jobs[0].id, jobs[2].id]));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(dismiss).toHaveBeenCalledWith(jobs[1].id);
    expect(toastMock).toHaveBeenCalledWith("Posting hidden", expect.objectContaining({ action: expect.objectContaining({ label: "Undo" }) }));
  });

  it("puts the posting back in place when the server refuses", async () => {
    let reject!: (e: unknown) => void;
    const dismiss = vi.fn(() => new Promise<void>((_, rej) => (reject = rej)));
    const { wrapper, jobs, ids } = setup({ dismiss });
    const { result } = renderHook(() => useDismissJob(), { wrapper });

    act(() => result.current.mutate({ job: jobs[1] }));
    await waitFor(() => expect(ids()).not.toContain(jobs[1].id));

    await act(async () => reject(new ApiError({ code: "INTERNAL", message: "boom", status: 500 })));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(ids()).toEqual(jobs.map((j) => j.id));
    expect(toastMock.error).toHaveBeenCalledWith("Couldn't hide that posting", expect.anything());
  });

  it("undo restores the posting at its old position", async () => {
    const undismiss = vi.fn(async () => {});
    const { wrapper, jobs, ids } = setup({ undismiss });
    const { result } = renderHook(() => ({ dismiss: useDismissJob(), undo: useUndismissJob() }), { wrapper });

    act(() => result.current.dismiss.mutate({ job: jobs[0] }));
    await waitFor(() => expect(result.current.dismiss.isSuccess).toBe(true));
    act(() => result.current.undo.mutate({ job: jobs[0], index: 0 }));
    await waitFor(() => expect(result.current.undo.isSuccess).toBe(true));
    expect(ids()).toEqual(jobs.map((j) => j.id));
    expect(undismiss).toHaveBeenCalledWith(jobs[0].id);
  });
});

describe("profile hooks", () => {
  it("reads null, then caches the saved profile", async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => ({ profile: useProfile(), save: useSaveProfile() }), { wrapper });
    await waitFor(() => expect(result.current.profile.isSuccess).toBe(true));
    expect(result.current.profile.data).toBeNull();

    act(() => result.current.save.mutate({ skills: ["Rust"], levels: [], terms: [], locations: [], remoteOk: true }));
    await waitFor(() => expect(result.current.profile.data?.skills).toEqual(["Rust"]));
  });
});
