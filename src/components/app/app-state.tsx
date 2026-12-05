"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { Status } from "@/shared/contract";
import { EMPTY_FILTERS, type BoardFilters } from "@/lib/filters";

export type BoardViewMode = "board" | "table";

type AppState = {
  filters: BoardFilters;
  setFilters: (f: BoardFilters | ((prev: BoardFilters) => BoardFilters)) => void;
  view: BoardViewMode;
  setView: (v: BoardViewMode) => void;
  openId: string | null;
  openApplication: (id: string | null) => void;
  quickAdd: { open: boolean; status: Status };
  openQuickAdd: (status?: Status) => void;
  closeQuickAdd: () => void;
  bulkOpen: boolean;
  setBulkOpen: (open: boolean) => void;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  discoverQuery: string;
  setDiscoverQuery: (query: string) => void;
};

const AppStateContext = createContext<AppState | null>(null);

export function useAppState(): AppState {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error("useAppState must be used inside AppStateProvider");
  return ctx;
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState<BoardFilters>(EMPTY_FILTERS);
  const [view, setView] = useState<BoardViewMode>("board");
  const [openId, openApplication] = useState<string | null>(null);
  const [quickAdd, setQuickAdd] = useState<{ open: boolean; status: Status }>({ open: false, status: "SAVED" });
  const [bulkOpen, setBulkOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [discoverQuery, setDiscoverQuery] = useState("");

  const value = useMemo<AppState>(
    () => ({
      filters,
      setFilters,
      view,
      setView,
      openId,
      openApplication,
      quickAdd,
      openQuickAdd: (status = "SAVED") => setQuickAdd({ open: true, status }),
      closeQuickAdd: () => setQuickAdd((q) => ({ ...q, open: false })),
      bulkOpen,
      setBulkOpen,
      paletteOpen,
      setPaletteOpen,
      discoverQuery,
      setDiscoverQuery,
    }),
    [filters, view, openId, quickAdd, bulkOpen, paletteOpen, discoverQuery],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}
