import { describe, expect, it } from "vitest";
import { detectProvider } from "../src/detect";

describe("detectProvider", () => {
  describe("anthropic", () => {
    it("detects request headers, even with retry-after present", () => {
      const headers = {
        "retry-after": "30",
        "anthropic-ratelimit-requests-limit": "50",
        "anthropic-ratelimit-requests-remaining": "0",
        "anthropic-ratelimit-requests-reset": "2026-09-19T10:31:00Z",
      };
      expect(detectProvider(headers)).toBe("anthropic");
    });

    it("detects token-only headers", () => {
      const headers = { "anthropic-ratelimit-tokens-remaining": "12000" };
      expect(detectProvider(headers)).toBe("anthropic");
    });
  });

  describe("openai", () => {
    it("detects request headers", () => {
      const headers = {
        "x-ratelimit-limit-requests": "10000",
        "x-ratelimit-remaining-requests": "9992",
        "x-ratelimit-reset-requests": "1m5.013s",
      };
      expect(detectProvider(headers)).toBe("openai");
    });

    it("detects token-only headers", () => {
      const headers = { "x-ratelimit-reset-tokens": "59.687s" };
      expect(detectProvider(headers)).toBe("openai");
    });
  });

  describe("github", () => {
    it("detects github-style headers", () => {
      const headers = {
        "x-ratelimit-limit": "60",
        "x-ratelimit-remaining": "32",
        "x-ratelimit-reset": "1789816241",
      };
      expect(detectProvider(headers)).toBe("github");
    });

    it("detects a single github-style header", () => {
      expect(detectProvider({ "x-ratelimit-reset": "1789816241" })).toBe(
        "github",
      );
    });

    it("stays github when retry-after is also present", () => {
      const headers = { "x-ratelimit-remaining": "0", "retry-after": "60" };
      expect(detectProvider(headers)).toBe("github");
    });
  });

  describe("standard", () => {
    it("detects a lone retry-after header", () => {
      expect(detectProvider({ "retry-after": "120" })).toBe("standard");
    });

    it("detects a lone retry-after HTTP-date", () => {
      const headers = { "retry-after": "Sat, 19 Sep 2026 16:40:00 GMT" };
      expect(detectProvider(headers)).toBe("standard");
    });
  });

  describe("unknown", () => {
    it("returns unknown for no headers", () => {
      expect(detectProvider({})).toBe("unknown");
    });

    it("returns unknown for unrelated headers", () => {
      const headers = { "content-type": "application/json", server: "nginx" };
      expect(detectProvider(headers)).toBe("unknown");
    });

    it("treats a blank header value as missing", () => {
      expect(detectProvider({ "x-ratelimit-remaining": "" })).toBe("unknown");
      expect(detectProvider({ "retry-after": "   " })).toBe("unknown");
    });
  });

  describe("priority", () => {
    it("prefers anthropic over openai and github", () => {
      const headers = {
        "anthropic-ratelimit-requests-limit": "50",
        "x-ratelimit-limit-requests": "10000",
        "x-ratelimit-limit": "60",
      };
      expect(detectProvider(headers)).toBe("anthropic");
    });

    it("prefers openai over github", () => {
      const headers = {
        "x-ratelimit-limit-requests": "10000",
        "x-ratelimit-limit": "60",
      };
      expect(detectProvider(headers)).toBe("openai");
    });
  });

  it("ignores header name case", () => {
    expect(detectProvider({ "X-RateLimit-Limit": "60" })).toBe("github");
    expect(detectProvider({ "RETRY-AFTER": "5" })).toBe("standard");
    expect(detectProvider({ "Anthropic-RateLimit-Requests-Limit": "50" })).toBe(
      "anthropic",
    );
  });

  it("works with a fetch Headers object", () => {
    const headers = new Headers({ "x-ratelimit-remaining-requests": "7" });
    expect(detectProvider(headers)).toBe("openai");
  });

  it("detects the provider even when the values are invalid", () => {
    const headers = { "x-ratelimit-remaining": "abc" };
    expect(detectProvider(headers)).toBe("github");
  });
});
