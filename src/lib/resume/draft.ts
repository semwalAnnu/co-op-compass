import type { JobLevel, UpdateProfileInput } from "@/shared/contract";
import { upcomingTerms } from "@/shared/matching";
import { extractSkills } from "@/shared/skills";

// Spelled the way job boards spell them, so a profile location matches posting locations.
const CITIES: Array<{ name: string; pattern: RegExp }> = [
  "Toronto",
  "Waterloo",
  "Kitchener",
  "Ottawa",
  "Montréal",
  "Vancouver",
  "Calgary",
  "Edmonton",
  "Halifax",
  "Winnipeg",
  "Mississauga",
  "Markham",
  "Burnaby",
  "Victoria",
  "Hamilton",
  "Guelph",
  "Kingston",
  "Saskatoon",
  "Regina",
  "Québec City",
  "New York",
  "San Francisco",
  "Seattle",
  "Boston",
  "Austin",
  "Chicago",
  "Los Angeles",
  "Denver",
  "Atlanta",
  "Palo Alto",
  "Mountain View",
  "Sunnyvale",
  "San Jose",
  "Redmond",
  "Pittsburgh",
  "Philadelphia",
].map((name) => {
  const flexible = name
    .replace(/é/g, "[eé]")
    .replace(/ /g, "\\s+");
  return { name, pattern: new RegExp(`(?<![\\p{L}])${flexible}(?![\\p{L}])`, "iu") };
});

export function guessLocations(text: string, max = 3): string[] {
  const hits: Array<{ name: string; at: number }> = [];
  for (const { name, pattern } of CITIES) {
    const match = pattern.exec(text);
    if (match) hits.push({ name, at: match.index });
  }
  return hits
    .sort((a, b) => a.at - b.at)
    .slice(0, max)
    .map((h) => h.name);
}

export function guessLevels(text: string): JobLevel[] {
  return /\bco-?op\b/i.test(text) ? ["COOP"] : ["INTERNSHIP"];
}

export function buildDraftProfile(text: string, now: Date = new Date()): UpdateProfileInput {
  return {
    skills: extractSkills(text),
    levels: guessLevels(text),
    terms: upcomingTerms(now).slice(0, 3),
    locations: guessLocations(text),
    remoteOk: true,
  };
}

export function emptyProfileDraft(now: Date = new Date()): UpdateProfileInput {
  return { skills: [], levels: ["INTERNSHIP"], terms: upcomingTerms(now).slice(0, 3), locations: [], remoteOk: true };
}
