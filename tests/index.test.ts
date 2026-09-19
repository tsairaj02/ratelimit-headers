import { describe, expect, it } from "vitest";
import * as api from "../src/index";

describe("public API", () => {
  it("exports only normalizeRateLimit at runtime", () => {
    expect(Object.keys(api)).toEqual(["normalizeRateLimit"]);
    expect(typeof api.normalizeRateLimit).toBe("function");
  });
});
