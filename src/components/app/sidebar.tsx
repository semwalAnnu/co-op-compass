"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Kbd } from "@/components/ui/kbd";
import { Tooltip } from "@/components/ui/tooltip";
import { useRepo } from "@/lib/repo/context";
import { useModKey } from "@/hooks/use-is-mac";
import { cn } from "@/lib/utils";
import { navItems } from "./nav-items";

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const pathname = usePathname();
  const { basePath, mode } = useRepo();
  const items = navItems(basePath);
  const modKey = useModKey();

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-surface-sunken transition-[width] duration-200 md:flex",
        collapsed ? "w-14" : "w-56",
      )}
    >
      <div className={cn("flex h-13 items-center border-b border-line", collapsed ? "justify-center" : "px-4")}>
        <Link href={mode === "demo" ? "/" : basePath} aria-label="Co-op Compass home" className="rounded-sm">
          <Logo compact={collapsed} />
        </Link>
      </div>

      <nav aria-label="Main" className="flex flex-1 flex-col gap-0.5 p-2">
        {items.map((item) => {
          const active = item.href === basePath ? pathname === basePath : pathname.startsWith(item.href);
          const link = (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] font-medium text-ink-muted transition-colors hover:bg-surface hover:text-ink",
                active && "bg-surface text-ink shadow-card",
                collapsed && "justify-center px-0",
              )}
            >
              <item.icon className={cn("size-4 shrink-0", active && "text-meridian-text")} aria-hidden />
              <span className={cn(collapsed && "sr-only")}>{item.label}</span>
            </Link>
          );
          return collapsed ? (
            <Tooltip key={item.href} content={item.label} side="right">
              {link}
            </Tooltip>
          ) : (
            link
          );
        })}
      </nav>

      {!collapsed && (
        <div className="mx-3 mb-3 rounded-md border border-line bg-surface px-3 py-2.5 text-xs text-ink-muted">
          <p className="mb-1.5 font-medium text-ink-soft">Shortcuts</p>
          <dl className="grid grid-cols-[1fr_auto] gap-y-1.5">
            <dt>New application</dt>
            <dd><Kbd>N</Kbd></dd>
            <dt>Search</dt>
            <dd><Kbd>/</Kbd></dd>
            <dt>Command menu</dt>
            <dd className="flex gap-0.5"><Kbd>{modKey}</Kbd><Kbd>K</Kbd></dd>
          </dl>
        </div>
      )}

      <div className={cn("border-t border-line p-2", collapsed && "flex justify-center")}>
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex h-8 items-center gap-2 rounded-md px-2 text-[13px] text-ink-muted transition-colors hover:bg-surface hover:text-ink"
        >
          {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  );
}
