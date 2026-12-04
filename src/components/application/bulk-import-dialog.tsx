"use client";

import { useMemo, useState } from "react";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { httpUrl, type ExtractResult } from "@/shared/contract";
import { useAppState } from "@/components/app/app-state";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateBatch } from "@/hooks/use-applications";
import { useRepo } from "@/lib/repo/context";
import { errorMessage } from "@/lib/repo/types";
import { cn, hostnameOf } from "@/lib/utils";

export const MAX_LINKS = 50;
const EXTRACT_CHUNK = 20;

export type ImportRow = {
  key: string;
  url: string;
  company: string;
  role: string;
  location: string;
  companyLogo: string | null;
  selected: boolean;
  error: string | null;
};

export function parseLinks(text: string): { urls: string[]; invalid: string[] } {
  const seen = new Set<string>();
  const urls: string[] = [];
  const invalid: string[] = [];
  for (const raw of text.split(/[\n,\s]+/)) {
    const line = raw.trim();
    if (!line) continue;
    const candidate = /^https?:\/\//i.test(line) ? line : `https://${line}`;
    const parsed = httpUrl.safeParse(candidate);
    if (!parsed.success || !new URL(parsed.data).hostname.includes(".")) {
      invalid.push(line);
      continue;
    }
    const normalized = new URL(parsed.data).toString();
    if (!seen.has(normalized)) {
      seen.add(normalized);
      urls.push(normalized);
    }
  }
  return { urls, invalid };
}

export function rowFromResult(r: ExtractResult, i: number): ImportRow {
  if (r.ok) {
    return {
      key: `${i}-${r.url}`,
      url: r.url,
      company: r.company ?? "",
      role: r.role ?? "",
      location: r.location ?? "",
      companyLogo: r.companyLogo,
      selected: !!(r.company && r.role),
      error: null,
    };
  }
  return { key: `${i}-${r.url}`, url: r.url, company: "", role: "", location: "", companyLogo: null, selected: false, error: r.error };
}

export function BulkImportDialog() {
  const { bulkOpen, setBulkOpen } = useAppState();
  return (
    <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
      {bulkOpen && (
        <DialogContent className="top-[6vh] max-h-[88vh] max-w-3xl">
          <BulkBody onDone={() => setBulkOpen(false)} />
        </DialogContent>
      )}
    </Dialog>
  );
}

function BulkBody({ onDone }: { onDone: () => void }) {
  const { repo } = useRepo();
  const [text, setText] = useState("");
  const [rows, setRows] = useState<ImportRow[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [parseNote, setParseNote] = useState<string | null>(null);
  const batch = useCreateBatch();
  const parsed = useMemo(() => parseLinks(text), [text]);

  async function preview(e: React.FormEvent) {
    e.preventDefault();
    if (parsed.urls.length === 0) {
      setParseNote("Paste at least one posting link, one per line.");
      return;
    }
    const urls = parsed.urls.slice(0, MAX_LINKS);
    setParseNote(
      [
        parsed.urls.length > MAX_LINKS ? `Only the first ${MAX_LINKS} links were used.` : null,
        parsed.invalid.length ? `Skipped ${parsed.invalid.length} line${parsed.invalid.length === 1 ? "" : "s"} that weren't links.` : null,
      ]
        .filter(Boolean)
        .join(" ") || null,
    );
    setLoading(true);
    try {
      const results: ExtractResult[] = [];
      for (let i = 0; i < urls.length; i += EXTRACT_CHUNK) {
        results.push(...(await repo.extract(urls.slice(i, i + EXTRACT_CHUNK))));
      }
      setRows(results.map(rowFromResult));
    } catch (err) {
      toast.error("Couldn't read those links", { description: errorMessage(err) });
      setRows(urls.map((url, i) => rowFromResult({ ok: false, url, error: "Auto-fill unavailable" }, i)));
    } finally {
      setLoading(false);
    }
  }

  function patch(key: string, p: Partial<ImportRow>) {
    setRows((rs) =>
      rs?.map((r) => {
        if (r.key !== key) return r;
        const next = { ...r, ...p };
        if (("company" in p || "role" in p) && !r.selected && next.company.trim() && next.role.trim() && !("selected" in p)) {
          next.selected = true;
        }
        return next;
      }) ?? null,
    );
  }

  const ready = (r: ImportRow) => r.company.trim() !== "" && r.role.trim() !== "";
  const selected = rows?.filter((r) => r.selected && ready(r)) ?? [];
  const failed = rows?.filter((r) => r.error).length ?? 0;
  const allChecked = rows && rows.length > 0 && rows.every((r) => r.selected || !ready(r)) && selected.length > 0;

  function submit() {
    if (selected.length === 0) return;
    batch.mutate(
      {
        applications: selected.map((r) => ({
          company: r.company.trim(),
          role: r.role.trim(),
          url: r.url,
          location: r.location.trim() || null,
          companyLogo: r.companyLogo,
          status: "SAVED" as const,
        })),
      },
      {
        onSuccess: (created) => {
          toast.success(`Added ${created.length} application${created.length === 1 ? "" : "s"} to Saved`);
          onDone();
        },
      },
    );
  }

  if (!rows) {
    return (
      <form onSubmit={preview} className="flex min-h-0 flex-col">
        <DialogHeader>
          <DialogTitle>Import links</DialogTitle>
          <DialogDescription>Paste up to {MAX_LINKS} posting links, one per line. You&apos;ll review everything before it&apos;s added.</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <Label htmlFor="bulk-links">Posting links</Label>
          <Textarea
            id="bulk-links"
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={10}
            spellCheck={false}
            placeholder={"https://jobs.lever.co/company/backend-co-op\nhttps://boards.greenhouse.io/company/jobs/123\nhttps://careers.example.com/intern"}
            className="mt-1.5 font-mono text-[12.5px]"
            aria-describedby="bulk-count"
          />
          <p id="bulk-count" className="mt-2 text-xs text-ink-muted tabular" aria-live="polite">
            {parsed.urls.length} link{parsed.urls.length === 1 ? "" : "s"} found
            {parsed.invalid.length > 0 && `, ${parsed.invalid.length} line${parsed.invalid.length === 1 ? "" : "s"} skipped`}
          </p>
          {parseNote && <p className="mt-1 text-xs text-danger-text" role="alert">{parseNote}</p>}
        </DialogBody>
        <DialogFooter>
          <Button onClick={onDone}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={loading || parsed.urls.length === 0}>
            {loading && <Loader2 className="animate-spin" />}
            {loading ? "Reading postings" : `Preview ${parsed.urls.length || ""} link${parsed.urls.length === 1 ? "" : "s"}`}
          </Button>
        </DialogFooter>
      </form>
    );
  }

  return (
    <div className="flex min-h-0 flex-col">
      <DialogHeader>
        <DialogTitle>Review import</DialogTitle>
        <DialogDescription>
          {rows.length - failed} of {rows.length} filled in from the posting
          {failed > 0 ? `. ${failed} need${failed === 1 ? "s" : ""} details typed in.` : "."} Edit anything before adding.
        </DialogDescription>
      </DialogHeader>
      <DialogBody className="px-0 py-0">
        {parseNote && <p className="border-b border-line px-5 py-2 text-xs text-ink-muted">{parseNote}</p>}
        <table className="w-full border-collapse text-[13px]">
          <caption className="sr-only">Links to import</caption>
          <thead className="sticky top-0 z-10 bg-surface-raised">
            <tr className="border-b border-line text-left text-ink-muted">
              <th scope="col" className="w-10 py-2 pl-5">
                <Checkbox
                  aria-label="Select all ready rows"
                  checked={allChecked ? true : selected.length > 0 ? "indeterminate" : false}
                  onCheckedChange={(c) => setRows((rs) => rs?.map((r) => ({ ...r, selected: !!c && ready(r) })) ?? null)}
                />
              </th>
              <th scope="col" className="py-2 pr-2 font-medium">Company</th>
              <th scope="col" className="py-2 pr-2 font-medium">Role</th>
              <th scope="col" className="hidden py-2 pr-5 font-medium sm:table-cell">Location</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className={cn("border-b border-line align-top last:border-0", !r.selected && "bg-surface-sunken/40")}>
                <td className="py-2.5 pl-5">
                  <Checkbox
                    className="mt-2"
                    aria-label={`Include ${r.company || hostnameOf(r.url) || r.url}`}
                    checked={r.selected}
                    disabled={!ready(r)}
                    onCheckedChange={(c) => patch(r.key, { selected: !!c })}
                  />
                </td>
                <td className="py-2 pr-2">
                  <Input
                    aria-label="Company"
                    value={r.company}
                    placeholder="Company"
                    onChange={(e) => patch(r.key, { company: e.target.value })}
                  />
                  <p className="mt-1 flex items-center gap-1 truncate text-[11px] text-ink-faint" title={r.url}>
                    {r.error && <AlertCircle className="size-3 shrink-0 text-danger-text" aria-hidden />}
                    <span className={cn("truncate", r.error && "text-danger-text")}>
                      {r.error ? `${r.error}: ` : ""}
                      {hostnameOf(r.url) ?? r.url}
                    </span>
                  </p>
                </td>
                <td className="py-2 pr-2">
                  <Input aria-label="Role" value={r.role} placeholder="Role" onChange={(e) => patch(r.key, { role: e.target.value })} />
                </td>
                <td className="hidden py-2 pr-5 sm:table-cell">
                  <Input
                    aria-label="Location"
                    value={r.location}
                    placeholder="Location"
                    onChange={(e) => patch(r.key, { location: e.target.value })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DialogBody>
      <DialogFooter className="justify-between">
        <Button variant="ghost" onClick={() => setRows(null)}>
          <ArrowLeft /> Edit links
        </Button>
        <Button variant="primary" onClick={submit} disabled={selected.length === 0 || batch.isPending}>
          {batch.isPending && <Loader2 className="animate-spin" />}
          Add {selected.length} application{selected.length === 1 ? "" : "s"}
        </Button>
      </DialogFooter>
    </div>
  );
}
