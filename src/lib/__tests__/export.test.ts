import { describe, expect, it } from "vitest";
import { toCSV } from "@/lib/export";
import { makeApp } from "./fixtures";

const BOM = "﻿";

describe("toCSV", () => {
  it("starts with a UTF-8 byte order mark and a header row", () => {
    const csv = toCSV([]);
    expect(csv.startsWith(BOM)).toBe(true);
    expect(csv.slice(1).split("\n")[0]).toBe("company,role,status,location,workMode,deadline,appliedAt,salary,url,notes,createdAt,updatedAt");
  });

  it("neutralises cells that a spreadsheet would run as a formula", () => {
    for (const payload of ["=HYPERLINK(\"http://x\")", "+1+1", "-2+3", "@SUM(A1)", "\tcmd", "\rcmd"]) {
      const row = toCSV([makeApp({ id: "1", company: payload })]).split("\n")[1];
      const cell = row.startsWith('"') ? row.slice(0, row.indexOf('",') + 1) : row.split(",")[0];
      expect(cell.startsWith(`"'`)).toBe(true);
    }
  });

  it("quotes commas, quotes and newlines", () => {
    const csv = toCSV([makeApp({ id: "1", company: 'Acme, "Inc"', notes: "line one\nline two" })]);
    expect(csv).toContain('"Acme, ""Inc"""');
    expect(csv).toContain('"line one\nline two"');
  });

  it("leaves ordinary values alone", () => {
    const row = toCSV([makeApp({ id: "1", company: "Shopify", role: "Intern" })]).split("\n")[1];
    expect(row.startsWith("Shopify,Intern,SAVED,")).toBe(true);
  });
});
