import { describe, expect, it } from "vitest";
import { dataBlockState, dataBlockUrl, isDataBlock, showsDataPages } from "./data-pages";

describe("US-DATA-01 and US-DATA-09 block pages", () => {
  it("serves the data blocks on staging, and on production once phase 3 ships", () => {
    expect(showsDataPages("staging", { shippedPhase: 1 })).toBe(true);
    expect(showsDataPages("production", { shippedPhase: 2 })).toBe(false);
    expect(showsDataPages("production", { shippedPhase: 3 })).toBe(true);
  });

  it("serves each block at /blocks/<name>, as search links it", () => {
    expect(dataBlockUrl("data-table-01")).toBe("/blocks/data-table-01");
    expect(isDataBlock("charts-01")).toBe(true);
    expect(isDataBlock("dashboard-01")).toBe(false);
  });

  it("reads only the known states from the query", () => {
    expect(dataBlockState("loading")).toBe("loading");
    expect(dataBlockState("virtualize")).toBe("virtualize");
    expect(dataBlockState("nope")).toBeUndefined();
    expect(dataBlockState(undefined)).toBeUndefined();
  });
});
