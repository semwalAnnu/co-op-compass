import { BarChart3, Compass, KanbanSquare, Settings, type LucideIcon } from "lucide-react";

export type NavItem = { label: string; href: string; icon: LucideIcon };

export function navItems(basePath: string): NavItem[] {
  return [
    { label: "Board", href: basePath, icon: KanbanSquare },
    { label: "Discover", href: `${basePath}/discover`, icon: Compass },
    { label: "Analytics", href: `${basePath}/analytics`, icon: BarChart3 },
    { label: "Settings", href: `${basePath}/settings`, icon: Settings },
  ];
}
