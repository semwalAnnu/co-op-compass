import { checkResumeFile, ResumeError } from "./file";

export { buildDraftProfile, emptyProfileDraft, guessLevels, guessLocations } from "./draft";
export { checkResumeFile, MAX_RESUME_BYTES, RESUME_ACCEPT, ResumeError, resumeKind, type ResumeKind } from "./file";

// Reads a resume entirely in the browser. Nothing is uploaded.
export async function readResumeText(file: File): Promise<string> {
  const kind = checkResumeFile(file);
  let text: string;
  try {
    const data = await file.arrayBuffer();
    if (kind === "pdf") {
      const { extractPdfText } = await import("./pdf");
      text = await extractPdfText(data);
    } else {
      const { extractDocxText } = await import("./docx");
      text = await extractDocxText(data);
    }
  } catch {
    throw new ResumeError("We couldn't read that file. It may be password-protected or damaged.");
  }
  if (text.replace(/\s/g, "").length < 20) {
    throw new ResumeError("We couldn't find any text in that file. Scanned resumes can't be read, so set up manually instead.");
  }
  return text;
}
