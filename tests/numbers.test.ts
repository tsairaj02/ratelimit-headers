import { describe, expect, it } from "vitest";
import { parseCount } from "../src/parsers/numbers";

describe("parseCount", () => {
  it.each([
    ["5000", 5000],
    ["1", 1],
    ["0", 0],
    ["007", 7],
  ])("parses %s as %i", (input, expected) => {
    expect(parseCount(input)).toBe(expected);
  });

  it.each([
    [undefined],
    [""],
    ["abc"],
    ["-1"],
    ["1.5"],
    ["12abc"],
    [" 5"],
    ["99999999999999999999"],
  ])("returns undefined for %j", (input) => {
    expect(parseCount(input)).toBeUndefined();
  });

  it("returns undefined for a digit string too large to be a number", () => {
    expect(parseCount("9".repeat(400))).toBeUndefined();
  });
});
