import { describe, expect, it } from "vitest";
import { freshnessLine, postedAgo, scoreBand, timeAgo, urlKey } from "@/components/discover/format";

const NOW = new Date("2026-12-04T12:00:00Z");
const ago = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000).toISOString();

describe("discover formatting", () => {
  it("rounds freshness to the nearest hour", () => {
    expect(timeAgo(ago(179), NOW)).toBe("3 hours ago");
    expect(timeAgo(ago(45), NOW)).toBe("45 minutes ago");
    expect(timeAgo(ago(60 * 50), NOW)).toBe("2 days ago");
  });

  it("explains when nothing has been fetched yet", () => {
    expect(freshnessLine(null, 10, NOW)).toBe("First listings arrive after the next daily refresh");
    expect(freshnessLine(ago(180), 0, NOW)).toBe("First listings arrive after the next daily refresh");
    expect(freshnessLine(ago(180), 4, NOW)).toBe("Updated 3 hours ago");
  });

  it("formats posted dates compactly", () => {
    expect(postedAgo(null, NOW)).toBeNull();
    expect(postedAgo(ago(60 * 5), NOW)).toBe("5h ago");
    expect(postedAgo(ago(60 * 24 * 3), NOW)).toBe("3d ago");
  });

  it("treats trailing slashes and www as the same posting", () => {
    expect(urlKey("https://www.Example.com/jobs/1/")).toBe(urlKey("https://example.com/jobs/1"));
    expect(urlKey("not a url")).toBeNull();
  });

  it("bands scores", () => {
    expect(scoreBand(60)).toBe("strong");
    expect(scoreBand(59)).toBe("fair");
    expect(scoreBand(10)).toBe("weak");
  });
});
