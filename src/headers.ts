import type { HeadersInput, HeadersLike, HeadersRecord } from "./types";

/** True if the input has a `get()` method, like the fetch `Headers` object. */
function isHeadersLike(input: HeadersInput): input is HeadersLike {
  return typeof (input as { get?: unknown }).get === "function";
}

/** Turns any raw header value into a trimmed string, or undefined if empty. */
function cleanValue(
  value: string | readonly string[] | null | undefined,
): string | undefined {
  if (value === null || value === undefined) return undefined;
  const text = typeof value === "string" ? value : value.join(", ");
  const trimmed = text.trim();
  return trimmed === "" ? undefined : trimmed;
}

/** Case-insensitive lookup in a plain object of headers. */
function getFromRecord(
  record: HeadersRecord,
  lowerName: string,
): string | undefined {
  for (const key of Object.keys(record)) {
    if (key.toLowerCase() === lowerName) {
      const value = cleanValue(record[key]);
      if (value !== undefined) return value;
    }
  }
  return undefined;
}

/**
 * Reads one header value, ignoring case.
 * Returns undefined if the header is missing or empty.
 */
export function getHeader(
  headers: HeadersInput,
  name: string,
): string | undefined {
  if (isHeadersLike(headers)) return cleanValue(headers.get(name));
  return getFromRecord(headers, name.toLowerCase());
}
