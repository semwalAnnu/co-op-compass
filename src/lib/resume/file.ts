export const MAX_RESUME_BYTES = 5 * 1024 * 1024;

export type ResumeKind = "pdf" | "docx";

export const RESUME_ACCEPT =
  ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export class ResumeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ResumeError";
  }
}

const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export function resumeKind(file: Pick<File, "name" | "type">): ResumeKind | null {
  const name = file.name.toLowerCase();
  if (file.type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  if (file.type === DOCX_MIME || name.endsWith(".docx")) return "docx";
  return null;
}

// Throws a ResumeError with a message that can go straight into the UI.
export function checkResumeFile(file: Pick<File, "name" | "type" | "size">): ResumeKind {
  const kind = resumeKind(file);
  if (!kind) throw new ResumeError("That file type isn't supported. Upload a PDF or Word (.docx) file.");
  if (file.size === 0) throw new ResumeError("That file is empty.");
  if (file.size > MAX_RESUME_BYTES) throw new ResumeError("That file is over 5 MB. Try exporting a smaller PDF.");
  return kind;
}
