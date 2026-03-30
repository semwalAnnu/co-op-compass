'use client';

import { useAuth } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import Hero from "./components/Hero";

export default function Home() {
  const { isSignedIn, isLoaded } = useAuth();

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <div className="compass-mark w-8 h-8 animate-spin" />
      </div>
    );
  }

  if (isSignedIn) {
    redirect("/dashboard");
  }

  return (
    <main className="min-h-[calc(100vh-4rem)]">
      <Hero />
    </main>
  );
}
