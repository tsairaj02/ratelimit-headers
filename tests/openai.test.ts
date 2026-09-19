import { describe, expect, it } from "vitest";
import { parseDurationMs, parseOpenAI } from "../src/parsers/openai";

describe("parseDurationMs", () => {
  it.each([
    ["6m0s", 360_000],
    ["1m5.013s", 65_013],
    ["57.783s", 57_783],
    ["12ms", 12],
    ["0s", 0],
    ["0ms", 0],
    ["1h", 3_600_000],
    ["1h2m3s", 3_723_000],
    ["1m", 60_000],
    ["1.5s", 1_500],
    ["120ms", 120],
  ])("parses %s as %i ms", (input, expected) => {
    expect(parseDurationMs(input)).toBe(expected);
  });

  it.each([
    [undefined],
    [""],
    ["abc"],
    ["5"],
    ["-5s"],
    ["1m-5s"],
    ["s"],
    ["1x"],
    ["1 m"],
    ["1d"],
    ["5S"],
    ["1.s"],
    ["1m5"],
  ])("returns undefined for %j", (input) => {
    expect(parseDurationMs(input)).toBeUndefined();
  });

  it("returns undefined for a duration too large to be a number", () => {
    expect(parseDurationMs("9".repeat(400) + "h")).toBeUndefined();
  });
});

describe("parseOpenAI", () => {
  const now = new Date("2026-09-19T16:38:00Z");

  it("parses a realistic OpenAI response", () => {
    const headers = {
      "x-ratelimit-limit-requests": "10000",
      "x-ratelimit-limit-tokens": "60000",
      "x-ratelimit-remaining-requests": "9992",
      "x-ratelimit-remaining-tokens": "312",
      "x-ratelimit-reset-requests": "1m5.013s",
      "x-ratelimit-reset-tokens": "59.687s",
    };
    expect(parseOpenAI(headers, now)).toEqual({
      limit: 10000,
      remaining: 9992,
      resetAt: new Date("2026-09-19T16:39:05.013Z"),
    });
  });

  it("adds a relative duration to the given time", () => {
    const headers = { "x-ratelimit-reset-requests": "6m0s" };
    expect(parseOpenAI(headers, now).resetAt).toEqual(
      new Date("2026-09-19T16:44:00.000Z"),
    );
  });

  it("ignores header name case", () => {
    const headers = {
      "X-RateLimit-Limit-Requests": "500",
      "X-RATELIMIT-REMAINING-REQUESTS": "499",
      "x-ratelimit-reset-REQUESTS": "12ms",
    };
    expect(parseOpenAI(headers, now)).toEqual({
      limit: 500,
      remaining: 499,
      resetAt: new Date("2026-09-19T16:38:00.012Z"),
    });
  });

  it("works with a fetch Headers object", () => {
    const headers = new Headers({
      "x-ratelimit-remaining-requests": "7",
      "x-ratelimit-reset-requests": "1s",
    });
    const result = parseOpenAI(headers, now);
    expect(result.remaining).toBe(7);
    expect(result.resetAt).toEqual(new Date("2026-09-19T16:38:01.000Z"));
  });

  it("keeps a real 0 as 0", () => {
    expect(
      parseOpenAI({ "x-ratelimit-remaining-requests": "0" }, now).remaining,
    ).toBe(0);
  });

  it("reads request limits only (token headers are ignored for now)", () => {
    const headers = {
      "x-ratelimit-limit-tokens": "60000",
      "x-ratelimit-remaining-tokens": "312",
      "x-ratelimit-reset-tokens": "59.687s",
    };
    expect(parseOpenAI(headers, now)).toEqual({
      limit: undefined,
      remaining: undefined,
      resetAt: undefined,
    });
  });

  it("returns all undefined when no headers are present", () => {
    expect(parseOpenAI({}, now)).toEqual({
      limit: undefined,
      remaining: undefined,
      resetAt: undefined,
    });
  });

  it("returns undefined for invalid values instead of throwing", () => {
    const headers = {
      "x-ratelimit-limit-requests": "abc",
      "x-ratelimit-remaining-requests": "-1",
      "x-ratelimit-reset-requests": "soon",
    };
    expect(parseOpenAI(headers, now)).toEqual({
      limit: undefined,
      remaining: undefined,
      resetAt: undefined,
    });
  });

  it("returns undefined when the reset would be beyond the Date range", () => {
    const headers = { "x-ratelimit-reset-requests": "9000000000000000ms" };
    expect(parseOpenAI(headers, now).resetAt).toBeUndefined();
  });

  it("keeps valid fields when only some are invalid", () => {
    const result = parseOpenAI(
      {
        "x-ratelimit-limit-requests": "500",
        "x-ratelimit-reset-requests": "oops",
      },
      now,
    );
    expect(result.limit).toBe(500);
    expect(result.resetAt).toBeUndefined();
  });
});
