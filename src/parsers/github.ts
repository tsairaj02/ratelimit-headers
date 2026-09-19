import { getHeader } from "../headers";
import type { HeadersInput, RateLimitFields } from "../types";
import { parseCount } from "./numbers";

/** "1789816241" (epoch seconds) -> Date. Undefined if invalid. */
function parseEpochSeconds(value: string | undefined): Date | undefined {
  const seconds = parseCount(value);
  if (seconds === undefined) return undefined;
  const date = new Date(seconds * 1000);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** Reads GitHub-style `x-ratelimit-*` headers. */
export function parseGithub(headers: HeadersInput): RateLimitFields {
  return {
    limit: parseCount(getHeader(headers, "x-ratelimit-limit")),
    remaining: parseCount(getHeader(headers, "x-ratelimit-remaining")),
    resetAt: parseEpochSeconds(getHeader(headers, "x-ratelimit-reset")),
  };
}
