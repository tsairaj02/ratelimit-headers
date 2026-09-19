import { describe, expect, it } from "vitest";
import { parseAnthropic, parseRfc3339 } from "../src/parsers/anthropic";

describe("parseRfc3339", () => {
  it.each([
    ["2026-09-19T10:31:00Z", "2026-09-19T10:31:00.000Z"],
    ["2026-09-19T10:31:00.123Z", "2026-09-19T10:31:00.123Z"],
    ["2026-09-19T16:01:00+05:30", "2026-09-19T10:31:00.000Z"],
    ["2026-09-19T02:31:00-08:00", "2026-09-19T10:31:00.000Z"],
  ])("parses %s", (input, expectedIso) => {
    expect(parseRfc3339(input)).toEqual(new Date(expectedIso));
  });

  it.each([
    [undefined],
    [""],
    ["abc"],
    ["2026-09-19"],
    ["2026-09-19 10:31:00Z"],
    ["2026-09-19T10:31:00"],
    ["2026-13-45T10:31:00Z"],
    ["2026-09-19T25:00:00Z"],
    ["1758300000"],
    ["Sat, 19 Sep 2026 16:40:00 GMT"],
  ])("returns undefined for %j", (input) => {
    expect(parseRfc3339(input)).toBeUndefined();
  });
});

describe("parseAnthropic", () => {
  it("parses a realistic Anthropic 429 response", () => {
    const headers = {
      "retry-after": "30",
      "anthropic-ratelimit-requests-limit": "50",
      "anthropic-ratelimit-requests-remaining": "0",
      "anthropic-ratelimit-requests-reset": "2026-09-19T10:31:00Z",
      "anthropic-ratelimit-tokens-remaining": "12000",
      "anthropic-ratelimit-tokens-reset": "2026-09-19T10:31:00Z",
    };
    expect(parseAnthropic(headers)).toEqual({
      limit: 50,
      remaining: 0,
      resetAt: new Date("2026-09-19T10:31:00.000Z"),
    });
  });

  it("ignores header name case", () => {
    const headers = {
      "Anthropic-RateLimit-Requests-Limit": "50",
      "ANTHROPIC-RATELIMIT-REQUESTS-REMAINING": "49",
      "anthropic-ratelimit-requests-RESET": "2026-09-19T10:31:00Z",
    };
    expect(parseAnthropic(headers)).toEqual({
      limit: 50,
      remaining: 49,
      resetAt: new Date("2026-09-19T10:31:00.000Z"),
    });
  });

  it("works with a fetch Headers object", () => {
    const headers = new Headers({
      "anthropic-ratelimit-requests-remaining": "10",
      "anthropic-ratelimit-requests-reset": "2026-09-19T10:31:00Z",
    });
    const result = parseAnthropic(headers);
    expect(result.remaining).toBe(10);
    expect(result.resetAt).toEqual(new Date("2026-09-19T10:31:00.000Z"));
  });

  it("keeps a real 0 as 0", () => {
    expect(
      parseAnthropic({ "anthropic-ratelimit-requests-remaining": "0" })
        .remaining,
    ).toBe(0);
  });

  it("reads request limits only (token headers are ignored for now)", () => {
    const headers = {
      "anthropic-ratelimit-tokens-limit": "100000",
      "anthropic-ratelimit-tokens-remaining": "12000",
      "anthropic-ratelimit-tokens-reset": "2026-09-19T10:31:00Z",
    };
    expect(parseAnthropic(headers)).toEqual({
      limit: undefined,
      remaining: undefined,
      resetAt: undefined,
    });
  });

  it("returns all undefined when no headers are present", () => {
    expect(parseAnthropic({})).toEqual({
      limit: undefined,
      remaining: undefined,
      resetAt: undefined,
    });
  });

  it("returns undefined for invalid values instead of throwing", () => {
    const headers = {
      "anthropic-ratelimit-requests-limit": "abc",
      "anthropic-ratelimit-requests-remaining": "-1",
      "anthropic-ratelimit-requests-reset": "tomorrow",
    };
    expect(parseAnthropic(headers)).toEqual({
      limit: undefined,
      remaining: undefined,
      resetAt: undefined,
    });
  });

  it("keeps valid fields when only some are invalid", () => {
    const result = parseAnthropic({
      "anthropic-ratelimit-requests-limit": "50",
      "anthropic-ratelimit-requests-reset": "not a date",
    });
    expect(result.limit).toBe(50);
    expect(result.resetAt).toBeUndefined();
  });
});
