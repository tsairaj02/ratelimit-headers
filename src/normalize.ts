import { detectProvider } from "./detect";
import { getHeader } from "./headers";
import { parseAnthropic } from "./parsers/anthropic";
import { parseGithub } from "./parsers/github";
import { parseOpenAI } from "./parsers/openai";
import { parseRetryAfterMs } from "./parsers/retry-after";
import type {
  HeadersInput,
  NormalizeOptions,
  RateLimitFields,
  RateLimitProvider,
  RateLimitResult,
} from "./types";

/** Uses the given `now` if it is a valid Date, otherwise the current time. */
function resolveNow(options: NormalizeOptions): Date {
  const { now } = options;
  return now !== undefined && !Number.isNaN(now.getTime()) ? now : new Date();
}

/** Runs the parser that matches the detected provider. */
function parseFields(
  provider: RateLimitProvider,
  headers: HeadersInput,
  now: Date,
): RateLimitFields {
  switch (provider) {
    case "anthropic":
      return parseAnthropic(headers);
    case "openai":
      return parseOpenAI(headers, now);
    case "github":
      return parseGithub(headers);
    case "standard":
    case "unknown":
      return { limit: undefined, remaining: undefined, resetAt: undefined };
  }
}

/**
 * How long to wait before the next request, in milliseconds.
 * 1. A valid `Retry-After` header always wins.
 * 2. Otherwise, if no requests remain and the reset time is known, wait until then.
 * 3. Otherwise there is no waiting information.
 * The result is never negative.
 */
function computeRetryAfterMs(
  headers: HeadersInput,
  fields: RateLimitFields,
  now: Date,
): number | undefined {
  const fromHeader = parseRetryAfterMs(getHeader(headers, "retry-after"), now);
  if (fromHeader !== undefined) return fromHeader;

  if (fields.remaining === 0 && fields.resetAt !== undefined) {
    return Math.max(0, fields.resetAt.getTime() - now.getTime());
  }
  return undefined;
}

/**
 * Reads rate-limit headers from an HTTP response and returns them in one
 * consistent shape. Anything that is missing or invalid is `undefined`.
 * Missing headers (`undefined` or `null`) are treated as "no headers".
 */
export function normalizeRateLimit(
  headers: HeadersInput | null | undefined,
  options: NormalizeOptions = {},
): RateLimitResult {
  const source: HeadersInput = headers ?? {};
  const now = resolveNow(options);
  const provider = detectProvider(source);
  const fields = parseFields(provider, source, now);
  const retryAfterMs = computeRetryAfterMs(source, fields, now);
  return { provider, ...fields, retryAfterMs };
}
