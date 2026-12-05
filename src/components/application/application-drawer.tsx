"use client";

import { useRef, useState } from "react";
import { ArrowUpRight, Check, Loader2, Trash2 } from "lucide-react";
import { STATUSES, type Application, type Status, type UpdateApplicationInput } from "@/shared/contract";
import { useAppState } from "@/components/app/app-state";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { StatusDot } from "@/components/ui/status-badge";
import {
  useApplicationEvents,
  useApplications,
  useDeleteApplication,
  useMoveApplication,
  useUpdateApplication,
} from "@/hooks/use-applications";
import { formatDay, formatTimestamp } from "@/lib/dates";
import { positionAtEnd } from "@/lib/position";
import { STATUS_LABELS } from "@/lib/statuses";
import { cn, hostnameOf, safeHttpUrl } from "@/lib/utils";
import { toast } from "sonner";
import { ApplicationFields } from "./application-fields";
import { CompanyLogo } from "./company-logo";
import { draftFromApplication, draftToInput, normalizeUrl, validateDraft, type Draft, type DraftErrors } from "./draft";
import { StatusTimeline } from "./status-timeline";

export function ApplicationDrawer() {
  const { openId, openApplication } = useAppState();
  const { data } = useApplications();
  const app = openId ? data?.find((a) => a.id === openId) : undefined;

  return (
    <Sheet open={!!app} onOpenChange={(open) => !open && openApplication(null)}>
      {app && (
        <SheetContent aria-describedby={undefined}>
          <DrawerBody key={app.id} app={app} all={data ?? []} onClose={() => openApplication(null)} />
        </SheetContent>
      )}
    </Sheet>
  );
}

function DrawerBody({ app, all, onClose }: { app: Application; all: Application[]; onClose: () => void }) {
  const update = useUpdateApplication();
  const move = useMoveApplication();
  const remove = useDeleteApplication();
  const events = useApplicationEvents(app.id);
  const [draft, setDraft] = useState<Draft>(() => draftFromApplication(app));
  const [errors, setErrors] = useState<DraftErrors>({});
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const latest = useRef(draft);
  const postingUrl = safeHttpUrl(app.url);
  const host = hostnameOf(postingUrl);
  const saving = app.id.startsWith("temp-");

  function save(input: UpdateApplicationInput) {
    if (saving) return;
    update.mutate({ id: app.id, input }, { onSuccess: () => setSavedAt(Date.now()) });
  }

  function onChange(patch: Partial<Draft>) {
    const next = { ...latest.current, ...patch };
    latest.current = next;
    setDraft(next);
    if ("workMode" in patch) save({ workMode: next.workMode === "" ? null : next.workMode });
  }

  function onCommit(field: keyof Draft) {
    if (field === "workMode") return;
    let d = latest.current;
    if (field === "url" && d.url.trim()) {
      d = { ...d, url: normalizeUrl(d.url) };
      latest.current = d;
      setDraft(d);
    }
    const errs = validateDraft(d);
    setErrors(errs);
    if (errs[field]) return;
    const input = draftToInput(d);
    const key = field as keyof typeof input;
    const before = draftToInput(draftFromApplication(app))[key];
    if (input[key] === before) return;
    save({ [key]: input[key] } as UpdateApplicationInput);
  }

  function changeStatus(status: Status) {
    if (saving || status === app.status) return;
    const column = all.filter((a) => a.status === status && a.id !== app.id).map((a) => a.position);
    move.mutate(
      { id: app.id, input: { status, position: positionAtEnd(column) } },
      { onSuccess: () => toast.success(`Moved to ${STATUS_LABELS[status]}`) },
    );
  }

  return (
    <>
      <div className="border-b border-line px-5 pb-4 pt-5 pr-12">
        <div className="flex items-start gap-3">
          <CompanyLogo company={app.company} src={app.companyLogo} size="lg" />
          <div className="min-w-0">
            <SheetTitle className="text-base font-semibold leading-snug text-ink">{app.role}</SheetTitle>
            <SheetDescription className="text-sm text-ink-muted">{app.company}</SheetDescription>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Select value={app.status} onValueChange={(v) => changeStatus(v as Status)} disabled={saving}>
            <SelectTrigger className="h-8 w-40" aria-label="Stage">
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
          {postingUrl && (
            <a
              href={postingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ variant: "secondary", size: "md" }), "max-w-56")}
            >
              <span className="truncate">Open posting{host ? ` on ${host}` : ""}</span>
              <ArrowUpRight className="text-ink-muted" />
            </a>
          )}
          <span className="ml-auto flex items-center gap-1 text-xs text-ink-faint" aria-live="polite">
            {saving ? (
              <>
                <Loader2 className="size-3 animate-spin" /> Adding
              </>
            ) : update.isPending ? (
              <>
                <Loader2 className="size-3 animate-spin" /> Saving
              </>
            ) : savedAt ? (
              <>
                <Check className="size-3" /> Saved
              </>
            ) : null}
          </span>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
        <section className="px-5 py-5" aria-label="Details">
          <fieldset disabled={saving} className="disabled:opacity-60">
            <ApplicationFields idPrefix="drawer" draft={draft} errors={errors} onChange={onChange} onCommit={onCommit} />
          </fieldset>
          <p className="mt-3 text-xs text-ink-faint">
            {saving ? "Editing unlocks once the application is saved." : "Changes save when you leave a field."}
          </p>
        </section>

        <section className="border-t border-line px-5 py-5" aria-labelledby="history-heading">
          <h3 id="history-heading" className="mb-3 text-[13px] font-semibold text-ink">
            History
          </h3>
          <StatusTimeline query={events} />
          <dl className="mt-4 grid grid-cols-2 gap-y-1 text-xs text-ink-muted">
            <dt>Added</dt>
            <dd className="text-right tabular">{formatTimestamp(app.createdAt)}</dd>
            {app.appliedAt && (
              <>
                <dt>Applied</dt>
                <dd className="text-right tabular">{formatTimestamp(app.appliedAt)}</dd>
              </>
            )}
            {app.deadline && (
              <>
                <dt>Deadline</dt>
                <dd className="text-right tabular">{formatDay(app.deadline)}</dd>
              </>
            )}
          </dl>
        </section>
      </div>

      <div className="flex items-center justify-between border-t border-line bg-surface-sunken/60 px-5 py-3">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="danger-ghost" size="sm" disabled={saving}>
              <Trash2 /> Delete
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogTitle>Delete this application?</AlertDialogTitle>
            <AlertDialogDescription>
              {app.role} at {app.company} and its history will be removed. This can&apos;t be undone.
            </AlertDialogDescription>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  onClose();
                  remove.mutate(app.id, { onSuccess: () => toast.success(`Deleted ${app.company}`) });
                }}
              >
                Delete application
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <Button size="sm" onClick={onClose}>
          Done
        </Button>
      </div>
    </>
  );
}
