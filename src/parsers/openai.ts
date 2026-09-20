import { getHeader } from "../headers";
import type { HeadersInput, RateLimitFields } from "../types";
import { parseCount } from "./numbers";

const FULL_DURATION = /^(?:\d+(?:\.\d+)?(?:ms|h|m|s))+$/;
const DURATION_PART = /\d+(?:\.\d+)?(?:ms|h|m|s)/g;

/** "5.013s" -> 5013, "2m" -> 120000. Only call this with a valid part. */
function partToMs(part: string): number {
  const amount = Number.parseFloat(part);
  if (part.endsWith("ms")) return amount;
  if (part.endsWith("h")) return amount * 3_600_000;
  if (part.endsWith("m")) return amount * 60_000;
  return amount * 1_000; // the only unit left is "s"
}

/**
 * Parses a duration like "1m5.013s", "6m0s", "57.783s" or "12ms"
 * into milliseconds. Returns undefined if the text is not a valid duration.
 */
export function parseDurationMs(value: string | undefined): number | undefined {
  if (value === undefined || !FULL_DURATION.test(value)) return undefined;

  let total = 0;
  for (const match of value.matchAll(DURATION_PART)) {
    total += partToMs(match[0]);
  }

  const rounded = Math.round(total);
  return Number.isSafeInteger(rounded) ? rounded : undefined;
}

/** "now + duration" as a Date. Undefined if the duration is invalid. */
function resetAtFromDuration(
  value: string | undefined,
  now: Date,
): Date | undefined {
  const ms = parseDurationMs(value);
  if (ms === undefined) return undefined;
  const date = new Date(now.getTime() + ms);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** Reads OpenAI-style `x-ratelimit-*-requests` headers. */
export function parseOpenAI(headers: HeadersInput, now: Date): RateLimitFields {
  return {
    limit: parseCount(getHeader(headers, "x-ratelimit-limit-requests")),
    remaining: parseCount(getHeader(headers, "x-ratelimit-remaining-requests")),
    resetAt: resetAtFromDuration(
      getHeader(headers, "x-ratelimit-reset-requests"),
      now,
    ),
  };
}
