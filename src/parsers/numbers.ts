/**
 * Parses a header value like "5000" into a whole number.
 * Returns undefined for anything else (missing, negative, decimal, text, too big).
 */
export function parseCount(value: string | undefined): number | undefined {
  if (value === undefined || !/^\d+$/.test(value)) return undefined;
  const count = Number(value);
  return Number.isSafeInteger(count) ? count : undefined;
}
