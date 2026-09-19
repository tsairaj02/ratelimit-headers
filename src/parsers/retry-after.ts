const DELAY_SECONDS = /^\d+$/;
const IMF_FIXDATE =
  /^[A-Za-z]{3}, \d{2} [A-Za-z]{3} \d{4} \d{2}:\d{2}:\d{2} GMT$/;

/**
 * Parses a `Retry-After` header value into a delay in milliseconds.
 * Supports delay-seconds ("120") and HTTP-date ("Wed, 21 Oct 2026 07:28:00 GMT").
 * A date in the past gives 0. Anything invalid gives undefined.
 */
export function parseRetryAfterMs(
  value: string | undefined,
  now: Date,
): number | undefined {
  if (value === undefined) return undefined;

  if (DELAY_SECONDS.test(value)) {
    const ms = Number(value) * 1000;
    return Number.isFinite(ms) ? ms : undefined;
  }

  if (IMF_FIXDATE.test(value)) {
    const target = Date.parse(value);
    if (Number.isNaN(target)) return undefined;
    return Math.max(0, target - now.getTime());
  }

  return undefined;
}
