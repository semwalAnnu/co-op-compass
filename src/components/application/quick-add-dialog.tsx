"use client";

import { useState } from "react";
import { ArrowLeft, Link2, Loader2, FileInput } from "lucide-react";
import { toast } from "sonner";
import { httpUrl } from "@/shared/contract";
import { useAppState } from "@/components/app/app-state";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateApplication, useExtract } from "@/hooks/use-applications";
import { errorMessage } from "@/lib/repo/types";
import { STATUS_LABELS } from "@/lib/statuses";
import { ApplicationFields } from "./application-fields";
import { draftToInput, EMPTY_DRAFT, normalizeUrl, validateDraft, type Draft, type DraftErrors } from "./draft";

export function QuickAddDialog() {
  const { quickAdd, closeQuickAdd } = useAppState();
  return (
    <Dialog open={quickAdd.open} onOpenChange={(open) => !open && closeQuickAdd()}>
      {quickAdd.open && (
        <DialogContent className="max-w-xl">
          <QuickAddBody initialStatus={quickAdd.status} onDone={closeQuickAdd} />
        </DialogContent>
      )}
    </Dialog>
  );
}

function QuickAddBody({ initialStatus, onDone }: { initialStatus: Draft["status"]; onDone: () => void }) {
  const [step, setStep] = useState<"link" | "form">("link");
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>({ ...EMPTY_DRAFT, status: initialStatus });
  const [errors, setErrors] = useState<DraftErrors>({});
  const extract = useExtract();
  const create = useCreateApplication();

  async function autofill(e: React.FormEvent) {
    e.preventDefault();
    const url = normalizeUrl(link);
    if (!httpUrl.safeParse(url).success) {
      setLinkError("Paste a full posting link, like https://jobs.lever.co/company/role");
      return;
    }
    setLinkError(null);
    try {
      const [result] = await extract.mutateAsync([url]);
      if (result?.ok) {
        setDraft((d) => ({
          ...d,
          url: result.url,
          company: result.company ?? d.company,
          role: result.role ?? d.role,
          location: result.location ?? d.location,
          companyLogo: result.companyLogo ?? d.companyLogo,
        }));
        setNotice("Filled in from the posting. Check the details before saving.");
      } else {
        setDraft((d) => ({ ...d, url }));
        setNotice(`Couldn't read that page${result && !result.ok ? ` (${result.error})` : ""}. Fill in the details below.`);
      }
    } catch (err) {
      setDraft((d) => ({ ...d, url }));
      setNotice(`Auto-fill isn't available right now: ${errorMessage(err)} Fill in the details below.`);
    }
    setStep("form");
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const d = { ...draft, url: normalizeUrl(draft.url) };
    const errs = validateDraft(d);
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      const first = Object.keys(errs)[0];
      document.getElementById(`quick-${first}`)?.focus();
      return;
    }
    create.mutate(draftToInput(d), {
      onSuccess: (app) => toast.success(`Added ${app.company} to ${STATUS_LABELS[app.status]}`),
    });
    onDone();
  }

  if (step === "link") {
    return (
      <form onSubmit={autofill} className="flex flex-col">
        <DialogHeader>
          <DialogTitle>Add application</DialogTitle>
          <DialogDescription>Paste a posting link and we&apos;ll fill in the company, role and location.</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <Label htmlFor="quick-link">Posting link</Label>
          <div className="relative mt-1.5">
            <Link2 className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
            <Input
              id="quick-link"
              autoFocus
              type="url"
              inputMode="url"
              placeholder="https://jobs.lever.co/company/role"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              className="h-10 pl-8"
              aria-invalid={linkError ? true : undefined}
              aria-describedby={linkError ? "quick-link-error" : undefined}
            />
          </div>
          {linkError && (
            <p id="quick-link-error" role="alert" className="mt-1.5 text-xs text-danger-text">
              {linkError}
            </p>
          )}
          <p className="mt-3 text-xs text-ink-muted">Works with Lever, Greenhouse, Ashby, Workday and most company career pages.</p>
        </DialogBody>
        <DialogFooter className="justify-between">
          <Button variant="ghost" onClick={() => setStep("form")}>
            Enter details manually
          </Button>
          <Button type="submit" variant="primary" disabled={!link.trim() || extract.isPending}>
            {extract.isPending ? <Loader2 className="animate-spin" /> : <FileInput />}
            {extract.isPending ? "Reading posting" : "Auto-fill from link"}
          </Button>
        </DialogFooter>
      </form>
    );
  }

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-col" noValidate>
      <DialogHeader>
        <DialogTitle>Add application</DialogTitle>
        <DialogDescription>{notice ?? "Fill in what you know. Only company and role are required."}</DialogDescription>
      </DialogHeader>
      <DialogBody>
        <ApplicationFields
          idPrefix="quick"
          draft={draft}
          errors={errors}
          onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
          showStatus
        />
      </DialogBody>
      <DialogFooter className="justify-between">
        <Button variant="ghost" onClick={() => setStep("link")}>
          <ArrowLeft /> Back
        </Button>
        <Button type="submit" variant="primary">
          Add application
        </Button>
      </DialogFooter>
    </form>
  );
}
