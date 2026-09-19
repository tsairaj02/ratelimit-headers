import { afterEach, describe, expect, it, vi } from "vitest";
import { normalizeRateLimit } from "../src/normalize";

// A fixed "current time" so the tests give the same result every day.
const now = new Date("2026-09-19T16:38:00Z");

// Moments around `now`, as epoch seconds (for GitHub-style headers).
const TWO_MINUTES_LATER = "1789836000"; // 2026-09-19T16:40:00Z
const TWO_MINUTES_EARLIER = "1789835760"; // 2026-09-19T16:36:00Z

describe("normalizeRateLimit", () => {
  describe("github", () => {
    it("returns the desired result when requests remain", () => {
      const headers = {
        "x-ratelimit-limit": "5000",
        "x-ratelimit-remaining": "4999",
        "x-ratelimit-reset": TWO_MINUTES_LATER,
      };
      expect(normalizeRateLimit(headers, { now })).toStrictEqual({
        provider: "github",
        limit: 5000,
        remaining: 4999,
        resetAt: new Date("2026-09-19T16:40:00.000Z"),
        retryAfterMs: undefined,
      });
    });

    it("waits until the reset time when no requests remain", () => {
      const headers = {
        "x-ratelimit-limit": "60",
        "x-ratelimit-remaining": "0",
        "x-ratelimit-reset": TWO_MINUTES_LATER,
      };
      expect(normalizeRateLimit(headers, { now })).toStrictEqual({
        provider: "github",
        limit: 60,
        remaining: 0,
        resetAt: new Date("2026-09-19T16:40:00.000Z"),
        retryAfterMs: 120_000,
      });
    });

    it("gives 0 when the reset time is already in the past", () => {
      const headers = {
        "x-ratelimit-remaining": "0",
        "x-ratelimit-reset": TWO_MINUTES_EARLIER,
      };
      expect(normalizeRateLimit(headers, { now }).retryAfterMs).toBe(0);
    });

    it("gives no retryAfterMs when requests remain, even if reset is past", () => {
      const headers = {
        "x-ratelimit-remaining": "5",
        "x-ratelimit-reset": TWO_MINUTES_EARLIER,
      };
      expect(normalizeRateLimit(headers, { now }).retryAfterMs).toBeUndefined();
    });

    it("gives no retryAfterMs when remaining is unknown", () => {
      const headers = { "x-ratelimit-reset": TWO_MINUTES_LATER };
      const result = normalizeRateLimit(headers, { now });
      expect(result.remaining).toBeUndefined();
      expect(result.retryAfterMs).toBeUndefined();
    });

    it("gives no retryAfterMs when remaining is 0 but reset is unknown", () => {
      const headers = { "x-ratelimit-remaining": "0" };
      const result = normalizeRateLimit(headers, { now });
      expect(result.remaining).toBe(0);
      expect(result.retryAfterMs).toBeUndefined();
    });

    it("honors retry-after even when requests remain (secondary limits)", () => {
      const headers = {
        "x-ratelimit-remaining": "4000",
        "retry-after": "60",
      };
      const result = normalizeRateLimit(headers, { now });
      expect(result.provider).toBe("github");
      expect(result.remaining).toBe(4000);
      expect(result.retryAfterMs).toBe(60_000);
    });
  });

  describe("openai", () => {
    it("waits for the reset duration when no requests remain", () => {
      const headers = {
        "x-ratelimit-limit-requests": "10000",
        "x-ratelimit-remaining-requests": "0",
        "x-ratelimit-reset-requests": "6m0s",
      };
      expect(normalizeRateLimit(headers, { now })).toStrictEqual({
        provider: "openai",
        limit: 10000,
        remaining: 0,
        resetAt: new Date("2026-09-19T16:44:00.000Z"),
        retryAfterMs: 360_000,
      });
    });

    it("gives no retryAfterMs when requests remain", () => {
      const headers = {
        "x-ratelimit-limit-requests": "10000",
        "x-ratelimit-remaining-requests": "9992",
        "x-ratelimit-reset-requests": "1m5.013s",
      };
      expect(normalizeRateLimit(headers, { now })).toStrictEqual({
        provider: "openai",
        limit: 10000,
        remaining: 9992,
        resetAt: new Date("2026-09-19T16:39:05.013Z"),
        retryAfterMs: undefined,
      });
    });
  });

  describe("anthropic", () => {
    it("prefers retry-after over the reset time", () => {
      const headers = {
        "retry-after": "30",
        "anthropic-ratelimit-requests-limit": "50",
        "anthropic-ratelimit-requests-remaining": "0",
        "anthropic-ratelimit-requests-reset": "2026-09-19T16:40:00Z",
      };
      expect(normalizeRateLimit(headers, { now })).toStrictEqual({
        provider: "anthropic",
        limit: 50,
        remaining: 0,
        resetAt: new Date("2026-09-19T16:40:00.000Z"),
        retryAfterMs: 30_000,
      });
    });

    it("falls back to the reset time when there is no retry-after", () => {
      const headers = {
        "anthropic-ratelimit-requests-remaining": "0",
        "anthropic-ratelimit-requests-reset": "2026-09-19T16:40:00Z",
      };
      expect(normalizeRateLimit(headers, { now }).retryAfterMs).toBe(120_000);
    });

    it("falls back to the reset time when retry-after is invalid", () => {
      const headers = {
        "retry-after": "soon",
        "anthropic-ratelimit-requests-remaining": "0",
        "anthropic-ratelimit-requests-reset": "2026-09-19T16:40:00Z",
      };
      expect(normalizeRateLimit(headers, { now }).retryAfterMs).toBe(120_000);
    });
  });

  describe("standard", () => {
    it("handles retry-after in seconds", () => {
      expect(
        normalizeRateLimit({ "retry-after": "120" }, { now }),
      ).toStrictEqual({
        provider: "standard",
        limit: undefined,
        remaining: undefined,
        resetAt: undefined,
        retryAfterMs: 120_000,
      });
    });

    it("handles a future retry-after HTTP-date", () => {
      const headers = { "retry-after": "Sat, 19 Sep 2026 16:40:00 GMT" };
      expect(normalizeRateLimit(headers, { now }).retryAfterMs).toBe(120_000);
    });

    it("gives 0 for a retry-after HTTP-date in the past", () => {
      const headers = { "retry-after": "Sat, 19 Sep 2026 16:00:00 GMT" };
      expect(normalizeRateLimit(headers, { now }).retryAfterMs).toBe(0);
    });

    it("gives undefined for an invalid retry-after", () => {
      const result = normalizeRateLimit({ "retry-after": "abc" }, { now });
      expect(result.provider).toBe("standard");
      expect(result.retryAfterMs).toBeUndefined();
    });
  });

  describe("unknown", () => {
    it("returns an all-undefined result for no headers", () => {
      expect(normalizeRateLimit({}, { now })).toStrictEqual({
        provider: "unknown",
        limit: undefined,
        remaining: undefined,
        resetAt: undefined,
        retryAfterMs: undefined,
      });
    });

    it("returns an all-undefined result for unrelated headers", () => {
      const headers = { "content-type": "application/json" };
      const result = normalizeRateLimit(headers, { now });
      expect(result.provider).toBe("unknown");
      expect(result.retryAfterMs).toBeUndefined();
    });
  });

  describe("robustness", () => {
    it("ignores header name case", () => {
      const headers = {
        "X-RateLimit-Limit": "60",
        "X-RATELIMIT-REMAINING": "0",
        "x-ratelimit-Reset": TWO_MINUTES_LATER,
        "Retry-After": "10",
      };
      const result = normalizeRateLimit(headers, { now });
      expect(result.provider).toBe("github");
      expect(result.limit).toBe(60);
      expect(result.remaining).toBe(0);
      expect(result.retryAfterMs).toBe(10_000);
    });

    it("works with a fetch Headers object", () => {
      const headers = new Headers({
        "x-ratelimit-remaining-requests": "0",
        "x-ratelimit-reset-requests": "1s",
      });
      const result = normalizeRateLimit(headers, { now });
      expect(result.provider).toBe("openai");
      expect(result.retryAfterMs).toBe(1_000);
    });

    it("does not throw on invalid values", () => {
      const headers = {
        "x-ratelimit-limit": "abc",
        "x-ratelimit-remaining": "-1",
        "x-ratelimit-reset": "soon",
        "retry-after": "later",
      };
      expect(normalizeRateLimit(headers, { now })).toStrictEqual({
        provider: "github",
        limit: undefined,
        remaining: undefined,
        resetAt: undefined,
        retryAfterMs: undefined,
      });
    });

    it("always returns every field, even when they are undefined", () => {
      const result = normalizeRateLimit({}, { now });
      expect(Object.keys(result).sort()).toEqual([
        "limit",
        "provider",
        "remaining",
        "resetAt",
        "retryAfterMs",
      ]);
    });

    it("never returns a negative retryAfterMs", () => {
      const headers = { "retry-after": "Sat, 19 Sep 2026 10:00:00 GMT" };
      expect(normalizeRateLimit(headers, { now }).retryAfterMs).toBe(0);
    });
  });

  describe("the `now` option", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it("uses the current time when `now` is not given", () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-09-19T16:38:00Z"));
      const headers = { "retry-after": "Sat, 19 Sep 2026 16:40:00 GMT" };
      expect(normalizeRateLimit(headers).retryAfterMs).toBe(120_000);
    });

    it("falls back to the current time when `now` is an invalid Date", () => {
      const headers = { "retry-after": "Sat, 19 Sep 2026 16:40:00 GMT" };
      const result = normalizeRateLimit(headers, {
        now: new Date("not a date"),
      });
      expect(Number.isFinite(result.retryAfterMs)).toBe(true);
      expect(result.retryAfterMs).toBeGreaterThanOrEqual(0);
    });
  });
});
