import { beforeEach, describe, expect, it, vi } from "vitest";
import { upcomingTerms } from "@/shared/matching";
import {
  buildDraftProfile,
  checkResumeFile,
  guessLevels,
  guessLocations,
  MAX_RESUME_BYTES,
  readResumeText,
  ResumeError,
} from "@/lib/resume";

const pdf = vi.hoisted(() => ({
  pages: [] as string[][],
  fail: false,
  workerOptions: { workerSrc: "" },
}));

vi.mock("pdfjs-dist", () => ({
  GlobalWorkerOptions: pdf.workerOptions,
  getDocument: () => ({
    promise: pdf.fail
      ? Promise.reject(new Error("Invalid PDF structure"))
      : Promise.resolve({
          numPages: pdf.pages.length,
          getPage: async (n: number) => ({
            getTextContent: async () => ({ items: pdf.pages[n - 1].map((str) => ({ str, hasEOL: true })) }),
          }),
        }),
    destroy: async () => {},
  }),
}));

const docx = vi.hoisted(() => ({ text: "" }));

vi.mock("mammoth/mammoth.browser", () => {
  const api = { extractRawText: async () => ({ value: docx.text, messages: [] }) };
  return { ...api, default: api };
});

const PDF_TYPE = "application/pdf";
const DOCX_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

function file(name: string, type: string, body = "binary-ish content") {
  return new File([body], name, { type });
}

beforeEach(() => {
  pdf.pages = [];
  pdf.fail = false;
  pdf.workerOptions.workerSrc = "";
  docx.text = "";
});

describe("buildDraftProfile", () => {
  const now = new Date("2026-12-04T12:00:00Z");
  const resume = `Jane Doe — Toronto, ON · jane@example.com
Computer Engineering co-op student at the University of Waterloo.
Built a React + TypeScript dashboard backed by Node.js and PostgreSQL, deployed with Docker on AWS.
Previously interned in Vancouver. Python, SQL, Git.`;

  it("pulls canonical skills from the text", () => {
    const draft = buildDraftProfile(resume, now);
    expect(draft.skills).toEqual(
      expect.arrayContaining(["React", "TypeScript", "Node.js", "PostgreSQL", "Docker", "AWS", "Python", "SQL", "Git"]),
    );
  });

  it("picks co-op when the resume mentions it", () => {
    expect(buildDraftProfile(resume, now).levels).toEqual(["COOP"]);
    expect(buildDraftProfile("Looking for a summer internship in software.", now).levels).toEqual(["INTERNSHIP"]);
    expect(guessLevels("Coop placement in 2027")).toEqual(["COOP"]);
  });

  it("defaults to the next three terms and remote ok", () => {
    const draft = buildDraftProfile(resume, now);
    expect(draft.terms).toEqual(upcomingTerms(now).slice(0, 3));
    expect(draft.remoteOk).toBe(true);
  });

  it("guesses up to three cities in the order they appear", () => {
    expect(buildDraftProfile(resume, now).locations).toEqual(["Toronto", "Waterloo", "Vancouver"]);
    expect(guessLocations("Montreal, QC and later New  York")).toEqual(["Montréal", "New York"]);
    expect(guessLocations("Ottawa Calgary Halifax Seattle Boston", 3)).toHaveLength(3);
  });

  it("does not treat parts of words as cities", () => {
    expect(guessLocations("Torontonian background, victorian era")).toEqual([]);
  });

  it("returns empty lists for empty text", () => {
    const draft = buildDraftProfile("", now);
    expect(draft.skills).toEqual([]);
    expect(draft.locations).toEqual([]);
  });
});

describe("checkResumeFile", () => {
  it("accepts PDF and DOCX by type or extension", () => {
    expect(checkResumeFile({ name: "cv.pdf", type: "", size: 10 })).toBe("pdf");
    expect(checkResumeFile({ name: "cv", type: PDF_TYPE, size: 10 })).toBe("pdf");
    expect(checkResumeFile({ name: "cv.DOCX", type: "", size: 10 })).toBe("docx");
    expect(checkResumeFile({ name: "cv", type: DOCX_TYPE, size: 10 })).toBe("docx");
  });

  it("rejects other types", () => {
    expect(() => checkResumeFile({ name: "cv.doc", type: "application/msword", size: 10 })).toThrow(ResumeError);
    expect(() => checkResumeFile({ name: "cv.png", type: "image/png", size: 10 })).toThrow(/PDF or Word/);
  });

  it("rejects files over 5 MB and empty files", () => {
    expect(() => checkResumeFile({ name: "cv.pdf", type: PDF_TYPE, size: MAX_RESUME_BYTES + 1 })).toThrow(/5 MB/);
    expect(checkResumeFile({ name: "cv.pdf", type: PDF_TYPE, size: MAX_RESUME_BYTES })).toBe("pdf");
    expect(() => checkResumeFile({ name: "cv.pdf", type: PDF_TYPE, size: 0 })).toThrow(/empty/);
  });
});

describe("readResumeText", () => {
  it("reads every PDF page and points pdf.js at its worker", async () => {
    pdf.pages = [["Software developer co-op", "TypeScript and React"], ["Kubernetes on GCP"]];
    const text = await readResumeText(file("cv.pdf", PDF_TYPE));
    expect(text).toContain("TypeScript and React");
    expect(text).toContain("Kubernetes on GCP");
    expect(pdf.workerOptions.workerSrc).toMatch(/pdf\.worker\.min\.mjs$/);
  });

  it("reads DOCX text", async () => {
    docx.text = "Experience with Django, PostgreSQL and Redis in Calgary.";
    await expect(readResumeText(file("cv.docx", DOCX_TYPE))).resolves.toContain("Django");
  });

  it("turns parser failures into a friendly error", async () => {
    pdf.fail = true;
    await expect(readResumeText(file("cv.pdf", PDF_TYPE))).rejects.toThrow(/couldn't read that file/);
  });

  it("explains when a file has no text layer", async () => {
    pdf.pages = [[" "]];
    await expect(readResumeText(file("scan.pdf", PDF_TYPE))).rejects.toThrow(/Scanned resumes/);
  });

  it("refuses unsupported files before parsing", async () => {
    await expect(readResumeText(file("cv.txt", "text/plain"))).rejects.toBeInstanceOf(ResumeError);
  });
});
