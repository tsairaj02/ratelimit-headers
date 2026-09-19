import { describe, expect, it } from "vitest";
import { getHeader } from "../src/headers";

describe("getHeader", () => {
  describe("with a plain object", () => {
    it("finds a header regardless of key case", () => {
      expect(getHeader({ "Retry-After": "120" }, "retry-after")).toBe("120");
      expect(getHeader({ "RETRY-AFTER": "120" }, "Retry-After")).toBe("120");
      expect(getHeader({ "retry-after": "120" }, "RETRY-AFTER")).toBe("120");
    });

    it("returns undefined when the header is missing", () => {
      expect(getHeader({ "x-other": "1" }, "retry-after")).toBeUndefined();
      expect(getHeader({}, "retry-after")).toBeUndefined();
    });

    it("returns undefined when the value is undefined", () => {
      expect(
        getHeader({ "retry-after": undefined }, "retry-after"),
      ).toBeUndefined();
    });

    it("trims whitespace around the value", () => {
      expect(getHeader({ "retry-after": "  120  " }, "retry-after")).toBe(
        "120",
      );
    });

    it("treats empty or blank values as missing", () => {
      expect(getHeader({ "retry-after": "" }, "retry-after")).toBeUndefined();
      expect(
        getHeader({ "retry-after": "   " }, "retry-after"),
      ).toBeUndefined();
    });

    it("joins array values with a comma", () => {
      expect(getHeader({ "x-multi": ["a", "b"] }, "x-multi")).toBe("a, b");
    });

    it("returns undefined for an empty array", () => {
      expect(getHeader({ "x-multi": [] }, "x-multi")).toBeUndefined();
    });

    it("uses a later key when an earlier duplicate-case key is empty", () => {
      expect(
        getHeader({ "Retry-After": "", "retry-after": "5" }, "retry-after"),
      ).toBe("5");
    });
  });

  describe("with a fetch Headers object", () => {
    it("finds a header regardless of case", () => {
      const headers = new Headers({ "X-RateLimit-Limit": "5000" });
      expect(getHeader(headers, "x-ratelimit-limit")).toBe("5000");
      expect(getHeader(headers, "X-RATELIMIT-LIMIT")).toBe("5000");
    });

    it("returns undefined when the header is missing", () => {
      expect(getHeader(new Headers(), "retry-after")).toBeUndefined();
    });
  });
});
