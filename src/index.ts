// Public entry point of the package.
// Only what is exported from this file is part of the public API.
export { normalizeRateLimit } from "./normalize";
export type {
  HeadersInput,
  HeadersLike,
  HeadersRecord,
  NormalizeOptions,
  RateLimitProvider,
  RateLimitResult,
} from "./types";
