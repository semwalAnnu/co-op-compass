import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/app/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { DemoRepoProvider } from "@/lib/repo/context";

export const metadata: Metadata = {
  title: "Demo",
  description: "Try Co-op Compass with sample applications. Nothing leaves your browser.",
};

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <DemoRepoProvider>
      <AppShell
        account={
          <Link href="/sign-up" className={buttonVariants({ variant: "secondary", size: "md" })}>
            Sign up
          </Link>
        }
      >
        {children}
      </AppShell>
    </DemoRepoProvider>
  );
}
