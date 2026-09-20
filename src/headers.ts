import type { HeadersInput, HeadersLike, HeadersRecord } from "./types";

/** True if the input has a `get()` method, like the fetch `Headers` object. */
function isHeadersLike(input: HeadersInput): input is HeadersLike {
  return typeof (input as { get?: unknown }).get === "function";
}

/** A string or a finite number becomes text. Anything else gives undefined. */
function scalarToText(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return undefined;
}

/**
 * Turns any raw header value (or list of values) into one trimmed string.
 * Blank and unusable parts are dropped. Returns undefined if nothing is left.
 */
function cleanValue(value: unknown): string | undefined {
  const parts: readonly unknown[] = Array.isArray(value) ? value : [value];
  const texts = parts.flatMap((part) => {
    const text = scalarToText(part)?.trim();
    return text === undefined || text === "" ? [] : [text];
  });
  return texts.length === 0 ? undefined : texts.join(", ");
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
 * Returns undefined if the header is missing or unusable.
 */
export function getHeader(
  headers: HeadersInput,
  name: string,
): string | undefined {
  // TypeScript forbids this, but plain JavaScript callers can pass undefined or null.
  if (typeof headers !== "object" || headers === null) return undefined;
  if (isHeadersLike(headers)) return cleanValue(headers.get(name));
  return getFromRecord(headers, name.toLowerCase());
}
