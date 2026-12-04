import { describe, expect, it } from "vitest";
import { EMPTY_DRAFT, draftToInput, validateDraft } from "@/components/application/draft";

describe("validateDraft", () => {
  it("asks for company and role", () => {
    expect(validateDraft(EMPTY_DRAFT)).toMatchObject({ company: "Add the company name", role: "Add the role title" });
  });
  it("rejects links that aren't http or https", () => {
    const errors = validateDraft({ ...EMPTY_DRAFT, company: "A", role: "B", url: "ftp://example.com/job" });
    expect(errors.url).toMatch(/http/);
  });
  it("passes a complete draft and maps blanks to null", () => {
    const d = { ...EMPTY_DRAFT, company: " Acme ", role: "Dev", url: "https://acme.io/jobs/1" };
    expect(validateDraft(d)).toEqual({});
    expect(draftToInput(d)).toMatchObject({ company: "Acme", location: null, workMode: null, deadline: null });
  });
});
