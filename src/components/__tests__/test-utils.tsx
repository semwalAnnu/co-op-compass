import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { AppStateProvider } from "@/components/app/app-state";
import { TooltipProvider } from "@/components/ui/tooltip";
import { RepoContextProvider } from "@/lib/repo/context";
import { createDemoRepo, type DemoRepo } from "@/lib/repo/demo-repo";

export function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
}

export function renderWithApp(ui: ReactNode, repo: DemoRepo = createDemoRepo({ storage: memoryStorage() })) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const result = render(
    <QueryClientProvider client={client}>
      <RepoContextProvider value={{ repo, mode: "demo", basePath: "/demo", scope: "demo", ready: true, resetDemo: () => repo.reset() }}>
        <TooltipProvider>
          <AppStateProvider>{ui}</AppStateProvider>
        </TooltipProvider>
      </RepoContextProvider>
    </QueryClientProvider>,
  );
  return { ...result, repo, client };
}
