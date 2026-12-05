"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useAuth } from "@clerk/nextjs";
import { useQueryClient } from "@tanstack/react-query";
import { createApiRepo } from "./api-repo";
import { createDemoRepo, type DemoRepo } from "./demo-repo";
import { createApiDiscoverRepo } from "./discover-api";
import { createDemoDiscoverRepo, type DemoDiscoverRepo } from "./discover-demo";
import type { DiscoverRepo } from "./discover-types";
import type { ApplicationsRepo } from "./types";

export type RepoContextValue = {
  repo: ApplicationsRepo;
  mode: "live" | "demo";
  basePath: "/dashboard" | "/demo";
  /** Part of every query key, so cached data never crosses between accounts. */
  scope: string;
  /** False until the live session is ready to make requests. */
  ready: boolean;
  resetDemo?: () => Promise<void>;
};

const RepoContext = createContext<RepoContextValue | null>(null);

export function useRepo(): RepoContextValue {
  const ctx = useContext(RepoContext);
  if (!ctx) throw new Error("useRepo must be used inside a RepoProvider");
  return ctx;
}

export function RepoContextProvider({ value, children }: { value: RepoContextValue; children: ReactNode }) {
  return <RepoContext.Provider value={value}>{children}</RepoContext.Provider>;
}

const DiscoverContext = createContext<DiscoverRepo | null>(null);

export function useDiscoverRepo(): DiscoverRepo {
  const ctx = useContext(DiscoverContext);
  if (!ctx) throw new Error("useDiscoverRepo must be used inside a RepoProvider");
  return ctx;
}

export function DiscoverRepoProvider({ repo, children }: { repo: DiscoverRepo; children: ReactNode }) {
  return <DiscoverContext.Provider value={repo}>{children}</DiscoverContext.Provider>;
}

export function LiveRepoProvider({ children }: { children: ReactNode }) {
  const { getToken, isLoaded, isSignedIn, userId } = useAuth();
  const qc = useQueryClient();
  const scope = `live:${userId ?? "signed-out"}`;

  useEffect(() => {
    qc.removeQueries({
      predicate: (q) => {
        const s = q.queryKey[1];
        return typeof s === "string" && s.startsWith("live:") && s !== scope;
      },
    });
  }, [qc, scope]);

  const value = useMemo<RepoContextValue>(
    () => ({
      repo: createApiRepo((options) => getToken(options)),
      mode: "live",
      basePath: "/dashboard",
      scope,
      ready: !!(isLoaded && isSignedIn),
    }),
    [getToken, scope, isLoaded, isSignedIn],
  );
  const discover = useMemo(() => createApiDiscoverRepo((options) => getToken(options)), [getToken]);
  return (
    <RepoContext.Provider value={value}>
      <DiscoverContext.Provider value={discover}>{children}</DiscoverContext.Provider>
    </RepoContext.Provider>
  );
}

export function DemoRepoProvider({ children }: { children: ReactNode }) {
  const [repo] = useState<DemoRepo>(() => createDemoRepo({ latency: 220 }));
  const [discover] = useState<DemoDiscoverRepo>(() => createDemoDiscoverRepo({ latency: 260 }));
  const queryClient = useQueryClient();
  const value = useMemo<RepoContextValue>(
    () => ({
      repo,
      mode: "demo",
      basePath: "/demo",
      scope: "demo",
      ready: true,
      resetDemo: async () => {
        await Promise.all([repo.reset(), discover.reset()]);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ["profile"] }),
          queryClient.invalidateQueries({ queryKey: ["jobs"] }),
        ]);
      },
    }),
    [repo, discover, queryClient],
  );
  return (
    <RepoContext.Provider value={value}>
      <DiscoverContext.Provider value={discover}>{children}</DiscoverContext.Provider>
    </RepoContext.Provider>
  );
}
