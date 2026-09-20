/**
 * Real response headers used by the tests.
 *
 * Captured from https://api.github.com/rate_limit on 2026-09-20 (unauthenticated).
 * `remaining` is 0 (most likely because the shared IP address had already used
 * its 60 free requests), so this is a genuine "limit reached" response.
 * The extra headers (security, CORS, ...) are kept on purpose: real responses are noisy.
 */
export const githubExhausted: Record<string, string> = {
  server: "fasthttp",
  date: "Sun, 20 Sep 2026 07:07:45 GMT",
  "content-type": "application/json; charset=utf-8",
  "content-length": "678",
  "x-ratelimit-limit": "60",
  "x-ratelimit-remaining": "0",
  "x-ratelimit-used": "60",
  "x-ratelimit-resource": "core",
  "x-ratelimit-reset": "1789888377",
  "access-control-allow-origin": "*",
  "access-control-expose-headers":
    "ETag, Link, Location, Retry-After, X-GitHub-OTP, X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset, X-OAuth-Scopes, X-Accepted-OAuth-Scopes, X-Poll-Interval, X-GitHub-Media-Type, Deprecation, Sunset",
  "cache-control": "no-cache",
  "content-security-policy": "default-src 'none'",
  "referrer-policy":
    "origin-when-cross-origin, strict-origin-when-cross-origin",
  "x-content-type-options": "nosniff",
  "x-frame-options": "deny",
  "x-github-media-type": "github.v3; format=json",
  "x-xss-protection": "1; mode=block",
  "x-github-request-id": "C003:7DFE3:7EF69A1:1A981841:6AAF8641",
  "x-github-edge-region": "iad",
};
