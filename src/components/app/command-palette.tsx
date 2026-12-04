"use client";

import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { FileStack, Monitor, Moon, Plus, Search, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { CompanyLogo } from "@/components/application/company-logo";
import { StatusBadge } from "@/components/ui/status-badge";
import { useApplications } from "@/hooks/use-applications";
import { useRepo } from "@/lib/repo/context";
import { useAppState } from "./app-state";
import { navItems } from "./nav-items";

const itemClass =
  "flex h-9 cursor-pointer select-none items-center gap-2.5 rounded-sm px-2 text-[13px] text-ink outline-none data-[selected=true]:bg-surface-sunken [&_svg]:size-4 [&_svg]:text-ink-muted";
const groupClass =
  "[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-ink-faint";

export function CommandPalette() {
  const { paletteOpen, setPaletteOpen, openQuickAdd, setBulkOpen, openApplication } = useAppState();
  const { basePath } = useRepo();
  const { data } = useApplications();
  const { setTheme } = useTheme();
  const router = useRouter();

  const run = (fn: () => void) => {
    setPaletteOpen(false);
    fn();
  };

  return (
    <DialogPrimitive.Root open={paletteOpen} onOpenChange={setPaletteOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-scrim data-[state=open]:animate-fade-in" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-[14vh] z-50 w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-lg border border-line bg-surface-raised shadow-overlay data-[state=open]:animate-pop-in"
        >
          <DialogPrimitive.Title className="sr-only">Command menu</DialogPrimitive.Title>
          <Command loop className="flex flex-col">
            <div className="flex items-center gap-2 border-b border-line px-3">
              <Search className="size-4 text-ink-faint" aria-hidden />
              <Command.Input
                autoFocus
                placeholder="Jump to an application or run a command"
                className="h-12 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-faint"
              />
            </div>
            <Command.List className="max-h-[min(60vh,420px)] overflow-y-auto p-1.5 scrollbar-thin">
              <Command.Empty className="px-3 py-8 text-center text-sm text-ink-muted">No matches.</Command.Empty>
              <Command.Group heading="Actions" className={groupClass}>
                <Command.Item className={itemClass} onSelect={() => run(() => openQuickAdd())}>
                  <Plus /> Add application
                </Command.Item>
                <Command.Item className={itemClass} onSelect={() => run(() => setBulkOpen(true))}>
                  <FileStack /> Import links
                </Command.Item>
              </Command.Group>
              <Command.Group heading="Go to" className={groupClass}>
                {navItems(basePath).map((item) => (
                  <Command.Item key={item.href} className={itemClass} onSelect={() => run(() => router.push(item.href))}>
                    <item.icon /> {item.label}
                  </Command.Item>
                ))}
              </Command.Group>
              {data && data.length > 0 && (
                <Command.Group heading="Applications" className={groupClass}>
                  {data.map((app) => (
                    <Command.Item
                      key={app.id}
                      value={`${app.company} ${app.role} ${app.id}`}
                      className={itemClass}
                      onSelect={() =>
                        run(() => {
                          router.push(basePath);
                          openApplication(app.id);
                        })
                      }
                    >
                      <CompanyLogo company={app.company} src={app.companyLogo} size="sm" />
                      <span className="min-w-0 flex-1 truncate">
                        <span className="font-medium">{app.company}</span>
                        <span className="text-ink-muted"> {app.role}</span>
                      </span>
                      <StatusBadge status={app.status} />
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              <Command.Group heading="Theme" className={groupClass}>
                <Command.Item className={itemClass} onSelect={() => run(() => setTheme("light"))}>
                  <Sun /> Light theme
                </Command.Item>
                <Command.Item className={itemClass} onSelect={() => run(() => setTheme("dark"))}>
                  <Moon /> Dark theme
                </Command.Item>
                <Command.Item className={itemClass} onSelect={() => run(() => setTheme("system"))}>
                  <Monitor /> Match system
                </Command.Item>
              </Command.Group>
            </Command.List>
          </Command>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
