import { describe, expect, it } from "vitest";
import { normalizeRateLimit } from "../src/normalize";
import { githubExhausted } from "./fixtures";

// The moment the response was received (its `date` header).
const capturedAt = new Date("2026-09-20T07:07:45Z");

describe("real GitHub response", () => {
  it("reports the exhausted limit and how long to wait", () => {
    expect(
      normalizeRateLimit(githubExhausted, { now: capturedAt }),
    ).toStrictEqual({
      provider: "github",
      limit: 60,
      remaining: 0,
      resetAt: new Date("2026-09-20T07:12:57.000Z"),
      retryAfterMs: 312_000,
    });
  });

  it("gives no retryAfterMs once requests are available again", () => {
    const headers = {
      ...githubExhausted,
      "x-ratelimit-remaining": "59",
      "x-ratelimit-used": "1",
    };
    expect(normalizeRateLimit(headers, { now: capturedAt })).toStrictEqual({
      provider: "github",
      limit: 60,
      remaining: 59,
      resetAt: new Date("2026-09-20T07:12:57.000Z"),
      retryAfterMs: undefined,
    });
  });

  it("gives 0 if we look at it after the reset time has passed", () => {
    const later = new Date("2026-09-20T08:00:00Z");
    expect(
      normalizeRateLimit(githubExhausted, { now: later }).retryAfterMs,
    ).toBe(0);
  });

  it("gives the same result from a real Headers object", () => {
    const fromPlain = normalizeRateLimit(githubExhausted, { now: capturedAt });
    const fromHeaders = normalizeRateLimit(new Headers(githubExhausted), {
      now: capturedAt,
    });
    expect(fromHeaders).toStrictEqual(fromPlain);
  });

  it("gives the same result when every header name is UPPERCASE", () => {
    const upper = Object.fromEntries(
      Object.entries(githubExhausted).map(([name, value]) => [
        name.toUpperCase(),
        value,
      ]),
    );
    expect(normalizeRateLimit(upper, { now: capturedAt })).toStrictEqual(
      normalizeRateLimit(githubExhausted, { now: capturedAt }),
    );
  });
});
