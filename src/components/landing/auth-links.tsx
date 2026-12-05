"use client";

import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function useSignedIn() {
  const { isLoaded, isSignedIn } = useAuth();
  return { isLoaded, signedIn: !!(isLoaded && isSignedIn) };
}

export function GetStartedLink({ className }: { className?: string }) {
  const { signedIn } = useSignedIn();
  return (
    <Link
      href={signedIn ? "/dashboard" : "/sign-up"}
      className={cn(buttonVariants({ variant: "primary", size: "lg" }), "h-11 px-5", className)}
    >
      Get started
    </Link>
  );
}

export function AccountLink({ className }: { className?: string }) {
  const { isLoaded, signedIn } = useSignedIn();
  return (
    <Link
      href={signedIn ? "/dashboard" : "/sign-in"}
      aria-hidden={!isLoaded || undefined}
      tabIndex={isLoaded ? undefined : -1}
      className={cn(buttonVariants({ variant: "ghost" }), !isLoaded && "invisible", className)}
    >
      {signedIn ? "Dashboard" : "Sign in"}
    </Link>
  );
}
