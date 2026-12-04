import { describe, expect, it } from "vitest";
import { safeHttpUrl } from "@/lib/utils";

describe("safeHttpUrl", () => {
  it("keeps http and https links", () => {
    expect(safeHttpUrl("https://jobs.lever.co/x")).toBe("https://jobs.lever.co/x");
    expect(safeHttpUrl("http://example.com")).toBe("http://example.com/");
  });
  it("drops scripts, data URIs, relative paths and junk", () => {
    for (const bad of ["javascript:alert(1)", "JAVASCRIPT:alert(1)", "data:text/html,hi", "/relative", "not a url", "", null, undefined]) {
      expect(safeHttpUrl(bad)).toBeNull();
    }
  });
});
