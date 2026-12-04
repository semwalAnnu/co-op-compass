import type { Metadata } from "next";
import { UserButton } from "@clerk/nextjs";
import { AppShell } from "@/components/app/app-shell";
import { LiveRepoProvider } from "@/lib/repo/context";

export const metadata: Metadata = { title: "Board", robots: { index: false } };

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <LiveRepoProvider>
      <AppShell account={<UserButton appearance={{ elements: { avatarBox: "size-7" } }} />}>{children}</AppShell>
    </LiveRepoProvider>
  );
}
