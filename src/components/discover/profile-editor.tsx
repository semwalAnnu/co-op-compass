"use client";

import { useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { JOB_LEVEL_LABELS, JOB_LEVELS, type JobLevel, type Term, type UpdateProfileInput } from "@/shared/contract";
import { formatTerm, upcomingTerms } from "@/shared/matching";
import { ALL_SKILLS, normalizeSkill } from "@/shared/skills";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { ChipInput } from "./chip-input";

function Field({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="mb-2.5 text-[13px] font-medium text-ink-soft">
        {title}
        {description && <span className="mt-0.5 block text-xs font-normal text-ink-faint">{description}</span>}
      </legend>
      {children}
    </fieldset>
  );
}

const sortTerms = (terms: Term[]) => {
  const order = ["WINTER", "SPRING", "SUMMER", "FALL"];
  return [...terms].sort((a, b) => {
    const [sa, ya] = a.split("_");
    const [sb, yb] = b.split("_");
    return Number(ya) - Number(yb) || order.indexOf(sa) - order.indexOf(sb);
  });
};

export function ProfileEditor({
  value,
  onChange,
}: {
  value: UpdateProfileInput;
  onChange: (next: UpdateProfileInput) => void;
}) {
  const [now] = useState(() => new Date());
  const offered = upcomingTerms(now, 6);
  const termOptions = sortTerms(Array.from(new Set([...offered, ...value.terms])));
  const set = <K extends keyof UpdateProfileInput>(key: K, v: UpdateProfileInput[K]) => onChange({ ...value, [key]: v });

  const toggleLevel = (level: JobLevel, on: boolean) =>
    set("levels", on ? JOB_LEVELS.filter((l) => l === level || value.levels.includes(l)) : value.levels.filter((l) => l !== level));

  const toggleTerm = (term: Term) =>
    set("terms", value.terms.includes(term) ? value.terms.filter((t) => t !== term) : sortTerms([...value.terms, term]).slice(0, 8));

  return (
    <div className="flex flex-col gap-7">
      <ChipInput
        label="Skills"
        values={value.skills}
        onChange={(skills) => set("skills", skills)}
        suggestions={ALL_SKILLS}
        normalize={normalizeSkill}
        placeholder="Add a skill, e.g. React or SQL"
        hint="Matches are based on these skills. Press Enter to add."
        emptyText="No skills yet. Add a few you'd want to use on the job."
      />

      <Field title="Looking for">
        <div className="flex flex-wrap gap-x-5 gap-y-2.5">
          {JOB_LEVELS.map((level) => {
            const id = `level-${level}`;
            return (
              <div key={level} className="flex items-center gap-2">
                <Checkbox
                  id={id}
                  checked={value.levels.includes(level)}
                  onCheckedChange={(c) => toggleLevel(level, c === true)}
                />
                <label htmlFor={id} className="text-sm text-ink">
                  {JOB_LEVEL_LABELS[level]}
                </label>
              </div>
            );
          })}
        </div>
      </Field>

      <Field title="Terms" description="When you could start. Pick any that work.">
        <div className="flex flex-wrap gap-1.5">
          {termOptions.map((term) => {
            const on = value.terms.includes(term);
            return (
              <button
                key={term}
                type="button"
                aria-pressed={on}
                onClick={() => toggleTerm(term)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[13px] font-medium transition-colors",
                  on
                    ? "border-meridian/50 bg-meridian-soft text-meridian-text"
                    : "border-line bg-surface text-ink-soft shadow-card hover:border-line-strong hover:text-ink",
                )}
              >
                {on && <Check className="size-3.5" aria-hidden />}
                {formatTerm(term)}
              </button>
            );
          })}
        </div>
      </Field>

      <ChipInput
        label="Locations"
        values={value.locations}
        onChange={(locations) => set("locations", locations)}
        max={10}
        placeholder="Add a city, e.g. Toronto"
        hint="Cities you'd work in. Leave empty to match anywhere."
      />

      <div className="flex items-center justify-between gap-4 rounded-md border border-line bg-surface-sunken/60 px-3 py-2.5">
        <div>
          <p id="remote-label" className="text-sm font-medium text-ink">
            Open to remote
          </p>
          <p className="text-xs text-ink-muted">Remote postings count as a location match.</p>
        </div>
        <Switch aria-labelledby="remote-label" checked={value.remoteOk} onCheckedChange={(on) => set("remoteOk", on)} />
      </div>
    </div>
  );
}
