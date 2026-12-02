import { describe, expect, it } from "vitest";
import { enabledFlags, type FlagTable, flagContextFromEnv, isFlagEnabled } from "./flags";

const table: FlagTable = {
  studioLink: { wave: "W4", description: "Open in Studio links" },
  proBlocks: { wave: "W3", description: "Pro blocks in the gallery" },
};

describe("feature flags", () => {
  it("hides a flag until its wave ships", () => {
    expect(isFlagEnabled(table, "studioLink", { wave: "W1" })).toBe(false);
    expect(isFlagEnabled(table, "studioLink", { wave: "W3" })).toBe(false);
    expect(isFlagEnabled(table, "studioLink", { wave: "W4" })).toBe(true);
    expect(isFlagEnabled(table, "studioLink", { wave: "W9" })).toBe(true);
  });

  it("lets overrides turn a flag on or off", () => {
    expect(isFlagEnabled(table, "studioLink", { wave: "W1", overrides: ["studioLink"] })).toBe(
      true,
    );
    expect(isFlagEnabled(table, "proBlocks", { wave: "W9", overrides: ["-proBlocks"] })).toBe(
      false,
    );
  });

  it("refuses unknown flags", () => {
    expect(() => isFlagEnabled(table, "nope", { wave: "W1" })).toThrow(/Unknown feature flag/);
  });

  it("reads the wave and overrides from the environment", () => {
    expect(flagContextFromEnv({})).toEqual({ wave: "W1", overrides: [] });
    expect(flagContextFromEnv({ KOLAM_WAVE: "w3", KOLAM_FLAGS: "studioLink, -proBlocks" })).toEqual(
      { wave: "W3", overrides: ["studioLink", "-proBlocks"] },
    );
    expect(() => flagContextFromEnv({ KOLAM_WAVE: "W12" })).toThrow(/KOLAM_WAVE/);
  });

  it("lists the flags that are on", () => {
    expect(enabledFlags(table, { wave: "W3" })).toEqual(["proBlocks"]);
  });
});
