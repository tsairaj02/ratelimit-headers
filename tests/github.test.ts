import { describe, expect, it } from "vitest";
import { parseGithub } from "../src/parsers/github";

describe("parseGithub", () => {
  it("parses a real GitHub response", () => {
    const headers = {
      "x-ratelimit-limit": "60",
      "x-ratelimit-remaining": "32",
      "x-ratelimit-used": "28",
      "x-ratelimit-resource": "core",
      "x-ratelimit-reset": "1789816241",
    };
    expect(parseGithub(headers)).toEqual({
      limit: 60,
      remaining: 32,
      resetAt: new Date("2026-09-19T11:10:41.000Z"),
    });
  });

  it("parses an authenticated response", () => {
    const headers = {
      "x-ratelimit-limit": "5000",
      "x-ratelimit-remaining": "4999",
      "x-ratelimit-reset": "1758300000",
    };
    expect(parseGithub(headers)).toEqual({
      limit: 5000,
      remaining: 4999,
      resetAt: new Date("2025-09-19T16:40:00.000Z"),
    });
  });

  it("ignores header name case", () => {
    const headers = {
      "X-RateLimit-Limit": "60",
      "X-RATELIMIT-REMAINING": "10",
      "x-RateLimit-Reset": "1758300000",
    };
    expect(parseGithub(headers).limit).toBe(60);
    expect(parseGithub(headers).remaining).toBe(10);
    expect(parseGithub(headers).resetAt).toEqual(
      new Date("2025-09-19T16:40:00.000Z"),
    );
  });

  it("works with a fetch Headers object", () => {
    const headers = new Headers({
      "x-ratelimit-limit": "60",
      "x-ratelimit-remaining": "59",
      "x-ratelimit-reset": "1758300000",
    });
    expect(parseGithub(headers).remaining).toBe(59);
  });

  describe("remaining", () => {
    it("keeps a real 0 as 0", () => {
      expect(parseGithub({ "x-ratelimit-remaining": "0" }).remaining).toBe(0);
    });

    it("is undefined (not 0) when the header is missing", () => {
      expect(
        parseGithub({ "x-ratelimit-limit": "60" }).remaining,
      ).toBeUndefined();
    });
  });

  it("returns all undefined when no headers are present", () => {
    expect(parseGithub({})).toEqual({
      limit: undefined,
      remaining: undefined,
      resetAt: undefined,
    });
  });

  it("returns undefined for invalid values instead of throwing", () => {
    const headers = {
      "x-ratelimit-limit": "abc",
      "x-ratelimit-remaining": "-1",
      "x-ratelimit-reset": "soon",
    };
    expect(parseGithub(headers)).toEqual({
      limit: undefined,
      remaining: undefined,
      resetAt: undefined,
    });
  });

  it("returns undefined for a reset value too large to be a number", () => {
    expect(
      parseGithub({ "x-ratelimit-reset": "9".repeat(400) }).resetAt,
    ).toBeUndefined();
  });

  it("returns undefined for a reset value beyond the Date range", () => {
    // A valid whole number, but 9,000,000,000,000 seconds is past the last date JavaScript supports.
    expect(
      parseGithub({ "x-ratelimit-reset": "9000000000000" }).resetAt,
    ).toBeUndefined();
  });

  it("keeps valid fields when only some are invalid", () => {
    const result = parseGithub({
      "x-ratelimit-limit": "60",
      "x-ratelimit-remaining": "oops",
    });
    expect(result.limit).toBe(60);
    expect(result.remaining).toBeUndefined();
  });
});
