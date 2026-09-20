import { describe, expectTypeOf, it } from "vitest";
import { normalizeRateLimit } from "../src/index";
import type {
  HeadersInput,
  RateLimitProvider,
  RateLimitResult,
} from "../src/index";

// These checks happen at compile time. `npm run typecheck` is what enforces them.
describe("public types", () => {
  it("normalizeRateLimit returns a RateLimitResult", () => {
    expectTypeOf(normalizeRateLimit).returns.toEqualTypeOf<RateLimitResult>();
  });

  it("RateLimitResult has exactly the promised shape", () => {
    expectTypeOf<RateLimitResult>().toEqualTypeOf<{
      provider: RateLimitProvider;
      limit: number | undefined;
      remaining: number | undefined;
      resetAt: Date | undefined;
      retryAfterMs: number | undefined;
    }>();
  });

  it("RateLimitProvider lists the known providers", () => {
    expectTypeOf<RateLimitProvider>().toEqualTypeOf<
      "github" | "openai" | "anthropic" | "standard" | "unknown"
    >();
  });

  it("the first argument accepts headers, null and undefined", () => {
    expectTypeOf(normalizeRateLimit)
      .parameter(0)
      .toEqualTypeOf<HeadersInput | null | undefined>();
  });
});
