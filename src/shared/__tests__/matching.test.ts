// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { Job, Profile } from "../contract";
import { detectCountry, detectLevel, detectWorkMode, parseTerm, rankJobs, scoreJob, upcomingTerms } from "../matching";
import { extractSkills, normalizeSkill } from "../skills";

const job = (overrides: Partial<Job> = {}): Job => ({
  id: "GREENHOUSE:acme:1",
  source: "GREENHOUSE",
  companySlug: "acme",
  company: "Acme",
  title: "Software Engineering Intern",
  url: "https://example.com/jobs/1",
  location: "Toronto, ON",
  country: "CA",
  workMode: null,
  level: "INTERNSHIP",
  term: "SUMMER_2027",
  tags: ["React", "TypeScript", "Node.js", "PostgreSQL"],
  postedAt: "2026-11-01T00:00:00Z",
  firstSeenAt: "2026-11-01T00:00:00Z",
  lastSeenAt: "2026-12-01T00:00:00Z",
  ...overrides,
});

const profile = (overrides: Partial<Profile> = {}): Profile => ({
  skills: ["React", "TypeScript", "Python"],
  levels: ["INTERNSHIP", "COOP"],
  terms: ["SUMMER_2027"],
  locations: ["Toronto"],
  remoteOk: true,
  updatedAt: "2026-12-01T00:00:00Z",
  ...overrides,
});

describe("extractSkills", () => {
  it("finds skills by alias and returns canonical names", () => {
    const skills = extractSkills("Built apps with ReactJS, Node, Postgres and C++. Deployed on AWS with Docker.");
    expect(skills).toEqual(expect.arrayContaining(["React", "Node.js", "PostgreSQL", "C++", "AWS", "Docker"]));
  });

  it("does not confuse Java with JavaScript or C++ with C#", () => {
    expect(extractSkills("JavaScript developer")).not.toContain("Java");
    expect(extractSkills("C++ only")).not.toContain("C#");
  });

  it("does not match aliases inside other words", () => {
    expect(extractSkills("restaurant nodes")).not.toContain("REST APIs");
    expect(extractSkills("tsunami")).not.toContain("TypeScript");
  });

  it("normalizes typed skills", () => {
    expect(normalizeSkill(" reactjs ")).toBe("React");
    expect(normalizeSkill("Haskell")).toBe("Haskell");
    expect(normalizeSkill("Underwater Basket Weaving")).toBe("Underwater Basket Weaving");
  });
});

describe("detectors", () => {
  it("detects level from titles", () => {
    expect(detectLevel("Software Developer Co-op (Winter 2027)")).toBe("COOP");
    expect(detectLevel("Data Analyst, Intern")).toBe("INTERNSHIP");
    expect(detectLevel("Software Engineer, New Grad")).toBe("NEW_GRAD");
    expect(detectLevel("Engineering Manager - Internal Systems")).toBeNull();
    expect(detectLevel("Senior Backend Engineer")).toBeNull();
  });

  it("parses terms", () => {
    expect(parseTerm("Software Intern - Summer 2027")).toBe("SUMMER_2027");
    expect(parseTerm("Co-op, Fall '26")).toBe("FALL_2026");
    expect(parseTerm("Autumn 2026 placement")).toBe("FALL_2026");
    expect(parseTerm("Intern")).toBeNull();
  });

  it("lists upcoming terms after the current season", () => {
    expect(upcomingTerms(new Date(2026, 11, 3), 3)).toEqual(["WINTER_2027", "SPRING_2027", "SUMMER_2027"]);
  });

  it("detects work mode and country", () => {
    expect(detectWorkMode("Remote - Canada")).toBe("REMOTE");
    expect(detectWorkMode("Toronto (Hybrid)")).toBe("HYBRID");
    expect(detectCountry("Waterloo, Ontario")).toBe("CA");
    expect(detectCountry("San Francisco, CA")).toBe("US");
    expect(detectCountry("London, UK")).toBeNull();
  });
});

describe("detector false positives", () => {
  it("ignores staff roles that mention students or interns", () => {
    expect(detectLevel("University Recruiter, Interns")).toBeNull();
    expect(detectLevel("Student Success Manager")).toBeNull();
    expect(detectLevel("Placement Manager")).toBeNull();
    expect(detectLevel("Early Career Program Lead")).toBeNull();
    expect(detectLevel("Product Manager Intern")).toBe("INTERNSHIP");
    expect(detectLevel("Student Software Developer")).toBe("INTERNSHIP");
  });

  it("only takes terms with plausible years", () => {
    const now = new Date(2026, 11, 4);
    expect(parseTerm("Founded in fall 2019, we build tools", now)).toBeNull();
    expect(parseTerm("Work 40 hours a week this summer 40", now)).toBeNull();
    expect(parseTerm("fall 12-16 weeks", now)).toBeNull();
    expect(parseTerm("Summer 2027 internship", now)).toBe("SUMMER_2027");
    expect(parseTerm("Co-op, Winter '27", now)).toBe("WINTER_2027");
  });

  it("does not read foreign country codes as states or provinces", () => {
    for (const place of ["Bengaluru, IN", "Berlin, DE", "Bogotá, CO", "Jakarta, ID", "Amsterdam, NL", "Bratislava, SK"]) {
      expect(detectCountry(place), place).toBeNull();
    }
    expect(detectCountry("Indianapolis, IN")).toBe("US");
    expect(detectCountry("Denver, CO")).toBe("US");
    expect(detectCountry("Bengaluru, IN")).toBeNull();
    expect(detectCountry("Amsterdam, NL")).toBeNull();
    expect(detectCountry("Berkeley, CA")).toBe("US");
    expect(detectCountry("Kanata, ON")).toBe("CA");
    expect(detectCountry("Remote - US")).toBe("US");
    expect(detectCountry("Quebec City, QC (Hybrid)")).toBe("CA");
  });
});

describe("scoreJob", () => {
  it("scores a strong match highly with readable reasons", () => {
    const result = scoreJob(job(), profile());
    expect(result.score).toBeGreaterThanOrEqual(70);
    expect(result.matchedSkills).toEqual(["React", "TypeScript"]);
    expect(result.reasons).toContain("Toronto, ON");
    expect(result.reasons).toContain("Summer 2027");
  });

  it("ranks better fits first", () => {
    const weak = job({ id: "weak", tags: ["Rust", "Kubernetes"], location: "Austin, TX", country: "US", term: "FALL_2027" });
    const strong = job({ id: "strong" });
    expect(rankJobs([weak, strong], profile()).map((j) => j.id)).toEqual(["strong", "weak"]);
  });

  it("counts remote jobs as a location match when remoteOk", () => {
    const remote = job({ location: "Remote", country: null, workMode: "REMOTE" });
    expect(scoreJob(remote, profile()).reasons).toContain("Remote");
    expect(scoreJob(remote, profile({ remoteOk: false })).reasons).not.toContain("Remote");
  });

  it("matches places regardless of accents", () => {
    const montreal = job({ location: "Montréal, QC" });
    expect(scoreJob(montreal, profile({ locations: ["Montreal"] })).reasons).toContain("Montréal, QC");
  });

  it("stays within 0-100", () => {
    const result = scoreJob(job(), profile({ skills: ["React", "TypeScript", "Node.js", "PostgreSQL"] }));
    expect(result.score).toBeLessThanOrEqual(100);
  });
});
