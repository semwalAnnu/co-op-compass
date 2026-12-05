import type { Application } from "@/shared/contract";

const COLUMNS: (keyof Application)[] = [
  "company",
  "role",
  "status",
  "location",
  "workMode",
  "deadline",
  "appliedAt",
  "salary",
  "url",
  "notes",
  "createdAt",
  "updatedAt",
];

const FORMULA_START = /^[=+\-@\t\r]/;

function escapeCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const s = String(value);
  if (FORMULA_START.test(s)) return `"'${s.replace(/"/g, '""')}"`;
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCSV(apps: Application[]): string {
  const rows = [COLUMNS.join(",")];
  for (const app of apps) rows.push(COLUMNS.map((c) => escapeCell(app[c])).join(","));
  return "\uFEFF" + rows.join("\n");
}

export function toJSON(apps: Application[]): string {
  return JSON.stringify(apps, null, 2);
}

export function downloadFile(filename: string, contents: string, type: string) {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
