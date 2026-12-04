"use client";

import { useSyncExternalStore } from "react";
import { isMac } from "@/lib/utils";

const subscribe = () => () => {};

export function useIsMac(): boolean {
  return useSyncExternalStore(subscribe, isMac, () => true);
}

export function useModKey(): string {
  return useIsMac() ? "⌘" : "Ctrl";
}
