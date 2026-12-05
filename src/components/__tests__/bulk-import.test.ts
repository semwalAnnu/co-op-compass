import { describe, expect, it } from "vitest";
import { parseLinks, rowFromResult } from "@/components/application/bulk-import-dialog";

describe("parseLinks", () => {
  it("normalises, dedupes and reports lines that aren't links", () => {
    const { urls, invalid } = parseLinks(
      "https://jobs.lever.co/a/role\n\njobs.lever.co/a/role\nboards.greenhouse.io/b/jobs/1\nnot-a-link\n",
    );
    expect(urls).toEqual(["https://jobs.lever.co/a/role", "https://boards.greenhouse.io/b/jobs/1"]);
    expect(invalid).toEqual(["not-a-link"]);
  });
});

describe("rowFromResult", () => {
  it("preselects complete rows and leaves failed rows for manual entry", () => {
    const ok = rowFromResult({ ok: true, url: "https://x.io/a", company: "X", role: "Dev", location: null, companyLogo: null }, 0);
    const failed = rowFromResult({ ok: false, url: "https://y.io", error: "Timed out" }, 1);
    expect(ok.selected).toBe(true);
    expect(failed).toMatchObject({ selected: false, error: "Timed out", company: "" });
  });
});
