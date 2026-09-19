import { describe, expect, it } from "vitest";
import { parseRetryAfterMs } from "../src/parsers/retry-after";

// A fixed "current time" so the tests give the same result every day.
const now = new Date("2026-09-19T16:38:00Z");

describe("parseRetryAfterMs", () => {
  describe("delay-seconds", () => {
    it.each([
      ["120", 120_000],
      ["1", 1_000],
      ["0", 0],
      ["3600", 3_600_000],
      ["2026", 2_026_000],
    ])("parses %s seconds as %i ms", (input, expected) => {
      expect(parseRetryAfterMs(input, now)).toBe(expected);
    });
  });

  describe("HTTP-date", () => {
    it("returns the time until a future date", () => {
      expect(parseRetryAfterMs("Sat, 19 Sep 2026 16:40:00 GMT", now)).toBe(
        120_000,
      );
    });

    it("returns 0 for a date in the past", () => {
      expect(parseRetryAfterMs("Sat, 19 Sep 2026 16:00:00 GMT", now)).toBe(0);
    });

    it("returns 0 when the date is exactly now", () => {
      expect(parseRetryAfterMs("Sat, 19 Sep 2026 16:38:00 GMT", now)).toBe(0);
    });
  });

  describe("invalid input", () => {
    it.each([
      [undefined],
      [""],
      ["abc"],
      ["-5"],
      ["1.5"],
      ["12abc"],
      ["tomorrow"],
      ["Sat, 32 Sep 2026 16:40:00 GMT"],
    ])("returns undefined for %j", (input) => {
      expect(parseRetryAfterMs(input, now)).toBeUndefined();
    });

    it("returns undefined for a digit string too large to be a number", () => {
      expect(parseRetryAfterMs("9".repeat(400), now)).toBeUndefined();
    });
  });
});
