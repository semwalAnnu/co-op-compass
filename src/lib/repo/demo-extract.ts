import type { ExtractResult } from "@/shared/contract";

const BOARD_HOSTS = ["lever.co", "greenhouse.io", "ashbyhq.com", "workable.com", "smartrecruiters.com"];
const STOP_WORDS = new Set(["jobs", "job", "careers", "career", "en", "us", "en-us", "listing", "detail", "openings", "global", "list", "company", "ca"]);

function titleCase(s: string): string {
  return s
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((w) => (w.length <= 3 && /^(qa|ui|ux|sre|ios|sql)$/i.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)))
    .join(" ");
}

function companyFrom(url: URL): string {
  const host = url.hostname.replace(/^www\./, "");
  const segments = url.pathname.split("/").filter(Boolean);
  if (BOARD_HOSTS.some((b) => host.endsWith(b)) && segments[0]) return titleCase(segments[0]);
  const workday = host.match(/^([a-z0-9-]+)\.wd\d+\.myworkdayjobs\.com$/);
  if (workday) return titleCase(workday[1]);
  const parts = host.split(".");
  const core = parts.length > 2 && ["jobs", "careers", "boards", "apply"].includes(parts[0]) ? parts[1] : parts[parts.length - 2] ?? parts[0];
  return titleCase(core);
}

function roleFrom(url: URL): string | null {
  const segments = url.pathname.split("/").filter(Boolean).reverse();
  for (const seg of segments) {
    const clean = decodeURIComponent(seg).replace(/\.[a-z]+$/, "");
    if (/^\d+$/.test(clean) || STOP_WORDS.has(clean.toLowerCase())) continue;
    if (/[a-z]/i.test(clean) && clean.includes("-")) return titleCase(clean);
  }
  return null;
}

export function extractFromUrl(raw: string): ExtractResult {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { ok: false, url: raw, error: "Not a valid link" };
  }
  if (!/^https?:$/.test(url.protocol) || !url.hostname.includes(".")) {
    return { ok: false, url: raw, error: "Not a valid link" };
  }
  return {
    ok: true,
    url: url.toString(),
    company: companyFrom(url),
    role: roleFrom(url) ?? "Software Developer Co-op",
    location: null,
    companyLogo: null,
  };
}
