"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import type { Profile, UpdateProfileInput } from "@/shared/contract";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useSaveProfile } from "@/hooks/use-discover";
import { profileProblem } from "./onboarding";
import { ProfileEditor } from "./profile-editor";

function toInput(profile: Profile): UpdateProfileInput {
  return {
    skills: profile.skills,
    levels: profile.levels,
    terms: profile.terms,
    locations: profile.locations,
    remoteOk: profile.remoteOk,
  };
}

export function ProfileSheet({ profile, open, onOpenChange }: { profile: Profile; open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {open && (
        <SheetContent>
          <SheetBody profile={profile} onDone={() => onOpenChange(false)} />
        </SheetContent>
      )}
    </Sheet>
  );
}

function SheetBody({ profile, onDone }: { profile: Profile; onDone: () => void }) {
  const save = useSaveProfile();
  const [draft, setDraft] = useState<UpdateProfileInput>(() => toInput(profile));
  const problem = profileProblem(draft);

  return (
    <>
      <div className="border-b border-line px-5 py-4 pr-12">
        <SheetTitle className="text-[15px] font-semibold text-ink">Edit profile</SheetTitle>
        <SheetDescription className="mt-0.5 text-[13px] text-ink-muted">
          Matches update as soon as you save.
        </SheetDescription>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 scrollbar-thin">
        <ProfileEditor value={draft} onChange={setDraft} />
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line bg-surface-sunken/60 px-5 py-3">
        <p className="min-w-0 text-xs text-ink-muted" aria-live="polite">
          {problem}
        </p>
        <div className="flex shrink-0 gap-2">
          <Button variant="ghost" onClick={onDone}>
            Cancel
          </Button>
          <Button variant="primary" disabled={!!problem || save.isPending} onClick={() => save.mutate(draft, { onSuccess: onDone })}>
            {save.isPending && <Loader2 className="animate-spin" />}
            Save profile
          </Button>
        </div>
      </div>
    </>
  );
}
