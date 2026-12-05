"use client";

import type { ReactNode } from "react";
import { ApplicationDrawer } from "@/components/application/application-drawer";
import { BulkImportDialog } from "@/components/application/bulk-import-dialog";
import { QuickAddDialog } from "@/components/application/quick-add-dialog";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { useLocalState } from "@/hooks/use-local-state";
import { useRepo } from "@/lib/repo/context";
import { AppStateProvider, useAppState } from "./app-state";
import { CommandPalette } from "./command-palette";
import { DemoBanner } from "./demo-banner";
import { Sidebar } from "./sidebar";
import { SEARCH_INPUT_ID, Topbar } from "./topbar";

function ShellFrame({ account, children }: { account: ReactNode; children: ReactNode }) {
  const { mode } = useRepo();
  const { openQuickAdd, paletteOpen, setPaletteOpen } = useAppState();
  const [collapsed, setCollapsed] = useLocalState("coop-compass:sidebar-collapsed", false);

  useHotkeys({
    n: () => openQuickAdd(),
    "/": () => document.getElementById(SEARCH_INPUT_ID)?.focus(),
    "mod+k": () => setPaletteOpen(!paletteOpen),
  });

  return (
    <div className="flex h-dvh overflow-hidden">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:shadow-lift"
      >
        Skip to content
      </a>
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {mode === "demo" && <DemoBanner />}
        <Topbar account={account} />
        <main id="main" tabIndex={-1} className="flex min-h-0 flex-1 flex-col overflow-y-auto p-3 outline-none scrollbar-thin sm:p-5">
          {children}
        </main>
      </div>
      <QuickAddDialog />
      <BulkImportDialog />
      <ApplicationDrawer />
      <CommandPalette />
    </div>
  );
}

export function AppShell({ account, children }: { account: ReactNode; children: ReactNode }) {
  return (
    <AppStateProvider>
      <ShellFrame account={account}>{children}</ShellFrame>
    </AppStateProvider>
  );
}
