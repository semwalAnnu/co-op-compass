"use client";

import type { ReactNode } from "react";
import { STATUSES, WORK_MODES } from "@/shared/contract";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusDot } from "@/components/ui/status-badge";
import { STATUS_LABELS, WORK_MODE_LABELS } from "@/lib/statuses";
import { cn } from "@/lib/utils";
import type { Draft, DraftErrors } from "./draft";

function Field({
  id,
  label,
  error,
  required,
  className,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={id}>
        {label}
        {required && <span className="text-danger-text" aria-hidden> *</span>}
      </Label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-danger-text">
          {error}
        </p>
      )}
    </div>
  );
}

export function ApplicationFields({
  idPrefix,
  draft,
  errors = {},
  onChange,
  onCommit,
  showStatus = false,
  showNotes = true,
}: {
  idPrefix: string;
  draft: Draft;
  errors?: DraftErrors;
  onChange: (patch: Partial<Draft>) => void;
  onCommit?: (field: keyof Draft) => void;
  showStatus?: boolean;
  showNotes?: boolean;
}) {
  const id = (k: string) => `${idPrefix}-${k}`;
  const text = (k: "company" | "role" | "url" | "location" | "salary") => ({
    id: id(k),
    value: draft[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange({ [k]: e.target.value }),
    onBlur: () => onCommit?.(k),
    "aria-invalid": errors[k] ? true : undefined,
    "aria-describedby": errors[k] ? `${id(k)}-error` : undefined,
  });

  return (
    <div className="grid grid-cols-1 gap-x-3 gap-y-4 sm:grid-cols-2">
      <Field id={id("company")} label="Company" required error={errors.company}>
        <Input {...text("company")} placeholder="Shopify" autoComplete="organization" />
      </Field>
      <Field id={id("role")} label="Role" required error={errors.role}>
        <Input {...text("role")} placeholder="Software Engineering Intern" />
      </Field>
      <Field id={id("url")} label="Posting link" error={errors.url} className="sm:col-span-2">
        <Input {...text("url")} type="url" inputMode="url" placeholder="https://jobs.example.com/…" />
      </Field>
      <Field id={id("location")} label="Location">
        <Input {...text("location")} placeholder="Toronto, ON" />
      </Field>
      <Field id={id("workMode")} label="Work mode">
        <Select
          value={draft.workMode || "NONE"}
          onValueChange={(v) => {
            onChange({ workMode: v === "NONE" ? "" : (v as Draft["workMode"]) });
            onCommit?.("workMode");
          }}
        >
          <SelectTrigger id={id("workMode")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="NONE">Not set</SelectItem>
            {WORK_MODES.map((m) => (
              <SelectItem key={m} value={m}>
                {WORK_MODE_LABELS[m]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field id={id("deadline")} label="Deadline">
        <Input
          id={id("deadline")}
          type="date"
          value={draft.deadline}
          onChange={(e) => onChange({ deadline: e.target.value })}
          onBlur={() => onCommit?.("deadline")}
          className="tabular"
        />
      </Field>
      <Field id={id("salary")} label="Pay">
        <Input {...text("salary")} placeholder="$32/hr" />
      </Field>
      {showStatus && (
        <Field id={id("status")} label="Stage" className="sm:col-span-2">
          <Select value={draft.status} onValueChange={(v) => onChange({ status: v as Draft["status"] })}>
            <SelectTrigger id={id("status")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  <span className="flex items-center gap-2">
                    <StatusDot status={s} /> {STATUS_LABELS[s]}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}
      {showNotes && (
        <Field id={id("notes")} label="Notes" className="sm:col-span-2">
          <Textarea
            id={id("notes")}
            value={draft.notes}
            onChange={(e) => onChange({ notes: e.target.value })}
            onBlur={() => onCommit?.("notes")}
            placeholder="Referrals, interview prep, people you talked to…"
            rows={5}
          />
        </Field>
      )}
    </div>
  );
}
