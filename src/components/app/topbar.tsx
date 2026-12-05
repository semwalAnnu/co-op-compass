"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Monitor, Moon, Plus, Search, Sun, X } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRepo } from "@/lib/repo/context";
import { useTheme } from "next-themes";
import { useModKey } from "@/hooks/use-is-mac";
import { cn } from "@/lib/utils";
import { useAppState } from "./app-state";
import { navItems } from "./nav-items";

export const SEARCH_INPUT_ID = "app-search";

export function Topbar({ account }: { account: ReactNode }) {
  const { filters, setFilters, openQuickAdd, setPaletteOpen, discoverQuery, setDiscoverQuery } = useAppState();
  const { basePath } = useRepo();
  const pathname = usePathname();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const items = navItems(basePath);
  const modKey = useModKey();
  const { setTheme } = useTheme();
  const current = [...items].reverse().find((i) => (i.href === basePath ? pathname === basePath : pathname.startsWith(i.href)));
  const onDiscover = pathname.startsWith(`${basePath}/discover`);
  const query = onDiscover ? discoverQuery : filters.query;
  const setQuery = (value: string) => (onDiscover ? setDiscoverQuery(value) : setFilters((f) => ({ ...f, query: value })));

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        el.blur();
      }
    };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-13 shrink-0 items-center gap-2 border-b border-line bg-canvas/90 px-3 backdrop-blur supports-[backdrop-filter]:bg-canvas/75 sm:px-4">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open navigation">
            <Menu />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {items.map((item) => (
            <DropdownMenuItem key={item.href} asChild>
              <Link href={item.href}>
                <item.icon /> {item.label}
              </Link>
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setTheme("light")}>
            <Sun /> Light theme
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setTheme("dark")}>
            <Moon /> Dark theme
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setTheme("system")}>
            <Monitor /> Match system
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <h1 className="hidden text-sm font-semibold text-ink sm:block sm:min-w-20">{current?.label ?? "Board"}</h1>

      <div className="relative min-w-0 flex-1 sm:ml-4 sm:max-w-xs lg:max-w-sm">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
        <label htmlFor={SEARCH_INPUT_ID} className="sr-only">
          {onDiscover ? "Search postings" : "Search applications"}
        </label>
        <input
          ref={inputRef}
          id={SEARCH_INPUT_ID}
          type="search"
          autoComplete="off"
          placeholder={onDiscover ? "Search roles, companies, skills" : "Search company, role, notes"}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!onDiscover && pathname !== basePath) router.push(basePath);
          }}
          className="h-8 w-full rounded-md border border-line bg-surface pl-8 pr-14 text-[13px] text-ink shadow-card placeholder:text-ink-faint hover:border-line-strong focus-visible:border-meridian focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-meridian/20 [&::-webkit-search-cancel-button]:hidden"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-sm p-1 text-ink-muted hover:text-ink"
            aria-label="Clear search"
          >
            <X className="size-3.5" />
          </button>
        ) : (
          <Kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 sm:inline-flex">/</Kbd>
        )}
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1 sm:ml-2">
        <Button
          variant="ghost"
          size="sm"
          className="hidden text-ink-muted lg:inline-flex"
          onClick={() => setPaletteOpen(true)}
          aria-label="Open command menu"
        >
          <Kbd>{modKey}</Kbd>
          <Kbd>K</Kbd>
        </Button>
        <Button variant="primary" size="md" onClick={() => openQuickAdd()} className={cn("gap-1")}>
          <Plus />
          <span className="hidden sm:inline">Add application</span>
          <span className="sr-only sm:hidden">Add application</span>
        </Button>
        <div className="hidden sm:block">
          <ThemeToggle />
        </div>
        <div className="flex items-center pl-1">{account}</div>
      </div>
    </header>
  );
}
