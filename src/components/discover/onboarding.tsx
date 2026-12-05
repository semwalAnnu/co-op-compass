"use client";

import { useRef, useState, type DragEvent } from "react";
import { ArrowLeft, ArrowRight, FileText, Loader2, LockKeyhole, Upload } from "lucide-react";
import { UpdateProfileSchema, type UpdateProfileInput } from "@/shared/contract";
import { Button } from "@/components/ui/button";
import { useSaveProfile } from "@/hooks/use-discover";
import { useRepo } from "@/lib/repo/context";
import { buildDraftProfile, emptyProfileDraft, readResumeText, RESUME_ACCEPT, ResumeError } from "@/lib/resume";
import { cn } from "@/lib/utils";
import { ProfileEditor } from "./profile-editor";

type Step = { kind: "upload" } | { kind: "parsing"; fileName: string } | { kind: "review"; fileName: string | null };

const SAMPLE_RESUME = `Computer Science co-op student in Waterloo. Projects in TypeScript, React and Node.js
with PostgreSQL, Docker and AWS. Python and SQL for data analysis. Git, unit testing, REST APIs.`;

export const PRIVACY_COPY = "Your resume never leaves this device — we only keep the skills you confirm.";

export function profileProblem(draft: UpdateProfileInput): string | null {
  if (draft.skills.length === 0) return "Add at least one skill so we have something to match on.";
  const parsed = UpdateProfileSchema.safeParse(draft);
  return parsed.success ? null : (parsed.error.issues[0]?.message ?? "Check your profile");
}

export function Onboarding() {
  const { mode } = useRepo();
  const save = useSaveProfile();
  const inputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>({ kind: "upload" });
  const [draft, setDraft] = useState<UpdateProfileInput>(() => emptyProfileDraft());
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setStep({ kind: "parsing", fileName: file.name });
    try {
      const text = await readResumeText(file);
      setDraft(buildDraftProfile(text));
      setStep({ kind: "review", fileName: file.name });
    } catch (e) {
      setError(e instanceof ResumeError ? e.message : "We couldn't read that file. Try another one.");
      setStep({ kind: "upload" });
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    void handleFile(e.dataTransfer.files?.[0]);
  }

  const problem = profileProblem(draft);

  return (
    <div className="mx-auto w-full max-w-2xl py-2 sm:py-6">
      <section
        aria-labelledby="discover-onboarding-title"
        className="overflow-hidden rounded-lg border border-line bg-surface shadow-card"
      >
        <header className="border-b border-line px-5 py-4 sm:px-6">
          <p className="text-xs font-medium text-ink-faint tabular">
            Step {step.kind === "review" ? 2 : 1} of 2
          </p>
          <h2 id="discover-onboarding-title" className="mt-1 text-[17px] font-semibold tracking-tight text-ink">
            {step.kind === "review" ? "Review your profile" : "Find roles that fit your skills"}
          </h2>
          <p className="mt-1 text-[13px] text-ink-muted">
            {step.kind === "review"
              ? step.fileName
                ? `We found ${draft.skills.length} skill${draft.skills.length === 1 ? "" : "s"} in ${step.fileName}. Keep what's accurate and add anything missing.`
                : "Tell us what you're good at and what you're looking for."
              : "Upload your resume and we'll rank fresh internship, co-op and new grad postings based on your skills."}
          </p>
        </header>

        {step.kind === "review" ? (
          <>
            <div className="px-5 py-5 sm:px-6">
              <ProfileEditor value={draft} onChange={setDraft} />
            </div>
            <footer className="flex flex-col-reverse gap-2 border-t border-line bg-surface-sunken/60 px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <Button variant="ghost" onClick={() => setStep({ kind: "upload" })}>
                <ArrowLeft /> {step.fileName ? "Use a different file" : "Upload a resume instead"}
              </Button>
              <div className="flex flex-col items-stretch gap-1.5 sm:items-end">
                <Button
                  variant="primary"
                  size="lg"
                  disabled={!!problem || save.isPending}
                  aria-describedby={problem ? "profile-problem" : undefined}
                  onClick={() => save.mutate(draft)}
                >
                  {save.isPending ? <Loader2 className="animate-spin" /> : null}
                  Show my matches
                  {!save.isPending && <ArrowRight />}
                </Button>
                {problem && (
                  <p id="profile-problem" className="text-xs text-ink-muted">
                    {problem}
                  </p>
                )}
              </div>
            </footer>
          </>
        ) : (
          <div className="px-5 py-5 sm:px-6">
            {step.kind === "parsing" ? (
              <div
                role="status"
                aria-live="polite"
                className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-lg border border-line bg-surface-sunken/60 px-6 text-center"
              >
                <Loader2 className="size-5 animate-spin text-meridian-text" aria-hidden />
                <div>
                  <p className="text-sm font-medium text-ink">Reading your resume…</p>
                  <p className="mt-0.5 max-w-xs truncate text-[13px] text-ink-muted">{step.fileName}</p>
                </div>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
              >
                <input
                  ref={inputRef}
                  id="resume-file"
                  type="file"
                  accept={RESUME_ACCEPT}
                  className="peer sr-only"
                  aria-describedby="resume-privacy"
                  onChange={(e) => void handleFile(e.target.files?.[0])}
                />
                <label
                  htmlFor="resume-file"
                  className={cn(
                    "flex min-h-48 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-line-strong bg-surface-sunken/60 px-6 py-8 text-center transition-colors",
                    "hover:border-meridian/60 hover:bg-meridian-soft/40 peer-focus-visible:border-meridian peer-focus-visible:ring-3 peer-focus-visible:ring-meridian/20",
                    dragging && "border-meridian bg-meridian-soft/60",
                  )}
                >
                  <span className="grid size-10 place-items-center rounded-lg border border-line bg-surface text-ink-muted shadow-card">
                    {dragging ? <FileText className="size-5" aria-hidden /> : <Upload className="size-5" aria-hidden />}
                  </span>
                  <span>
                    <span className="block text-sm font-medium text-ink">
                      {dragging ? "Drop to read it" : "Drop your resume here, or choose a file"}
                    </span>
                    <span className="mt-0.5 block text-[13px] text-ink-muted">PDF or Word (.docx), up to 5 MB</span>
                  </span>
                </label>
              </div>
            )}

            {error && (
              <p role="alert" className="mt-3 rounded-md bg-danger-soft px-3 py-2 text-[13px] text-danger-text">
                {error}
              </p>
            )}

            <p id="resume-privacy" className="mt-4 flex items-start gap-2 text-[13px] text-ink-soft">
              <LockKeyhole className="mt-0.5 size-3.5 shrink-0 text-meridian-text" aria-hidden />
              {PRIVACY_COPY}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4">
              <Button
                variant="link"
                size="sm"
                disabled={step.kind === "parsing"}
                onClick={() => {
                  setError(null);
                  setDraft(emptyProfileDraft());
                  setStep({ kind: "review", fileName: null });
                }}
              >
                Set up manually instead
              </Button>
              {mode === "demo" && (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={step.kind === "parsing"}
                  onClick={() => {
                    setError(null);
                    setDraft(buildDraftProfile(SAMPLE_RESUME));
                    setStep({ kind: "review", fileName: "sample-resume.pdf" });
                  }}
                >
                  <FileText /> Try a sample resume
                </Button>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
