"use client";

import { ErrorState } from "@/components/states";
import { useProfile } from "@/hooks/use-discover";
import { Onboarding } from "./onboarding";
import { Results, ResultsSkeleton } from "./results";

export function DiscoverScreen() {
  const profile = useProfile();

  if (profile.isPending) return <ResultsSkeleton />;
  if (profile.isError) {
    return <ErrorState title="Couldn't load your profile" error={profile.error} onRetry={() => profile.refetch()} />;
  }
  if (!profile.data) return <Onboarding />;
  return <Results profile={profile.data} />;
}
