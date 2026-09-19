import { getHeader } from "../headers";
import type { HeadersInput, RateLimitFields } from "../types";
import { parseCount } from "./numbers";

const RFC3339 =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

/**
 * Parses an RFC 3339 timestamp like "2026-09-19T10:31:00Z" into a Date.
 * Returns undefined if the text is not a valid timestamp.
 */
export function parseRfc3339(value: string | undefined): Date | undefined {
  if (value === undefined || !RFC3339.test(value)) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** Reads Anthropic-style `anthropic-ratelimit-requests-*` headers. */
export function parseAnthropic(headers: HeadersInput): RateLimitFields {
  return {
    limit: parseCount(getHeader(headers, "anthropic-ratelimit-requests-limit")),
    remaining: parseCount(
      getHeader(headers, "anthropic-ratelimit-requests-remaining"),
    ),
    resetAt: parseRfc3339(
      getHeader(headers, "anthropic-ratelimit-requests-reset"),
    ),
  };
}
