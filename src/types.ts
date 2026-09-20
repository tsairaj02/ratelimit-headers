/**
 * Which header format we recognized.
 * "github" means GitHub-style `x-ratelimit-*` headers (many other APIs use them too).
 * "standard" means only the standard `Retry-After` header was found.
 */

export type RateLimitProvider =
  | "github"
  | "openai"
  | "anthropic"
  | "standard"
  | "unknown";

/** Anything with a `get(name)` method, like the fetch `Headers` object. */
export interface HeadersLike {
  get(name: string): string | null;
}

/**
 * A plain object of headers, like the ones Node.js or axios give you.
 * Values are usually strings, but numbers and arrays are read too.
 * Anything else (booleans, null, objects) is ignored.
 */
export type HeadersRecord = Record<string, unknown>;

/** What the user can pass in. */
export type HeadersInput = HeadersLike | HeadersRecord;

/** The normalized result. Every field is always present; unknown = undefined. */
export interface RateLimitResult {
  /** Which header format was detected. */
  provider: RateLimitProvider;
  /** Total requests allowed in the current window. */
  limit: number | undefined;
  /** Requests left. `undefined` means unknown, NOT zero. */
  remaining: number | undefined;
  /** When the limit resets. */
  resetAt: Date | undefined;
  /**
   * How long to wait (in milliseconds) before the next request is safe.
   * Set when a `Retry-After` header exists, or when `remaining` is 0 and a
   * reset time is known. Never negative. `undefined` means no waiting info.
   */
  retryAfterMs: number | undefined;
}

export interface NormalizeOptions {
  /** Current time. Defaults to `new Date()`. Mainly useful for tests. */
  now?: Date;
}

/**
 * INTERNAL (not exported from index.ts).
 * What a provider parser returns. `provider` and `retryAfterMs` are added later
 * by normalizeRateLimit().
 */
export type RateLimitFields = Pick<
  RateLimitResult,
  "limit" | "remaining" | "resetAt"
>;
