import { describe, expect, it } from "vitest";
import { dataBlockState, showsDataPages } from "./data-pages";

describe("US-DATA-01 and US-DATA-09 block pages", () => {
  it("serves the data pages on staging, and on production once phase 3 ships", () => {
    expect(showsDataPages("staging", { shippedPhase: 1 })).toBe(true);
    expect(showsDataPages("production", { shippedPhase: 2 })).toBe(false);
    expect(showsDataPages("production", { shippedPhase: 3 })).toBe(true);
  });

  it("reads only the known states from the query", () => {
    expect(dataBlockState("loading")).toBe("loading");
    expect(dataBlockState("virtualize")).toBe("virtualize");
    expect(dataBlockState("nope")).toBeUndefined();
    expect(dataBlockState(undefined)).toBeUndefined();
  });
});
