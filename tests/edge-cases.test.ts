import { describe, expect, it } from "vitest";
import { getHeader } from "../src/headers";
import { normalizeRateLimit } from "../src/normalize";

const now = new Date("2026-09-19T16:38:00Z");

const EMPTY_RESULT = {
  provider: "unknown",
  limit: undefined,
  remaining: undefined,
  resetAt: undefined,
  retryAfterMs: undefined,
};

describe("edge cases", () => {
  describe("the headers object itself is missing", () => {
    it("treats undefined as no headers", () => {
      expect(normalizeRateLimit(undefined, { now })).toStrictEqual(
        EMPTY_RESULT,
      );
    });

    it("treats null as no headers", () => {
      expect(normalizeRateLimit(null, { now })).toStrictEqual(EMPTY_RESULT);
    });

    it("does not crash on non-object input from plain JavaScript", () => {
      const result = normalizeRateLimit("retry-after: 5" as never, { now });
      expect(result).toStrictEqual(EMPTY_RESULT);
    });
  });

  describe("unexpected value types (like axios can give)", () => {
    it("accepts numbers, booleans and null", () => {
      const headers: Record<
        string,
        string | number | boolean | string[] | null | undefined
      > = {
        "x-ratelimit-limit": 60,
        "x-ratelimit-remaining": 0,
        "x-ratelimit-reset": 1789836000,
        "x-powered-by": true,
        "content-length": null,
      };
      expect(normalizeRateLimit(headers, { now })).toStrictEqual({
        provider: "github",
        limit: 60,
        remaining: 0,
        resetAt: new Date("2026-09-19T16:40:00.000Z"),
        retryAfterMs: 120_000,
      });
    });

    it("reads a numeric retry-after", () => {
      const result = normalizeRateLimit({ "retry-after": 5 }, { now });
      expect(result.provider).toBe("standard");
      expect(result.retryAfterMs).toBe(5_000);
    });

    it.each([
      ["a boolean", true],
      ["an object", {}],
      ["NaN", Number.NaN],
      ["Infinity", Number.POSITIVE_INFINITY],
    ])("ignores %s as a header value", (_label, value) => {
      expect(
        getHeader({ "retry-after": value }, "retry-after"),
      ).toBeUndefined();
    });

    it("joins arrays of numbers", () => {
      expect(getHeader({ "x-multi": [5, 10] }, "x-multi")).toBe("5, 10");
    });

    it("drops blank and unusable items in arrays", () => {
      expect(getHeader({ "x-multi": ["", "5"] }, "x-multi")).toBe("5");
      expect(getHeader({ "x-multi": ["", "  "] }, "x-multi")).toBeUndefined();
      expect(getHeader({ "x-multi": [true, "a"] }, "x-multi")).toBe("a");
    });

    it("handles a get() method that returns a number", () => {
      expect(getHeader({ get: () => 5 }, "retry-after")).toBe("5");
    });
  });
});
