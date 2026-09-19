import { getHeader } from "./headers";
import type { HeadersInput, RateLimitProvider } from "./types";

const ANTHROPIC_HEADERS = [
  "anthropic-ratelimit-requests-limit",
  "anthropic-ratelimit-requests-remaining",
  "anthropic-ratelimit-requests-reset",
  "anthropic-ratelimit-tokens-limit",
  "anthropic-ratelimit-tokens-remaining",
  "anthropic-ratelimit-tokens-reset",
] as const;

const OPENAI_HEADERS = [
  "x-ratelimit-limit-requests",
  "x-ratelimit-remaining-requests",
  "x-ratelimit-reset-requests",
  "x-ratelimit-limit-tokens",
  "x-ratelimit-remaining-tokens",
  "x-ratelimit-reset-tokens",
] as const;

const GITHUB_HEADERS = [
  "x-ratelimit-limit",
  "x-ratelimit-remaining",
  "x-ratelimit-reset",
] as const;

function hasAny(headers: HeadersInput, names: readonly string[]): boolean {
  return names.some((name) => getHeader(headers, name) !== undefined);
}

/**
 * Guesses which header format the response uses, by looking at header names.
 * The most specific formats are checked first.
 */
export function detectProvider(headers: HeadersInput): RateLimitProvider {
  if (hasAny(headers, ANTHROPIC_HEADERS)) return "anthropic";
  if (hasAny(headers, OPENAI_HEADERS)) return "openai";
  if (hasAny(headers, GITHUB_HEADERS)) return "github";
  if (getHeader(headers, "retry-after") !== undefined) return "standard";
  return "unknown";
}
