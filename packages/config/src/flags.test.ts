import { describe, expect, it } from "vitest";
import {
  enabledFlags,
  type FlagTable,
  flagContextFromEnv,
  hasPhaseShipped,
  isFlagEnabled,
  isPhaseFlagOn,
  phaseContextFromEnv,
  phaseFlags,
  phases,
  phaseWaves,
  shippedPhase,
} from "./flags";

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

describe("phase flags", () => {
  it("says phase 1 has shipped and phase 2 is still being built", () => {
    expect(shippedPhase).toBe(1);
    expect(hasPhaseShipped(1)).toBe(true);
    expect(hasPhaseShipped(2)).toBe(false);
  });

  it("turns a control on once its phase ships, and not before", () => {
    expect(isPhaseFlagOn("blocks", { shippedPhase: 3 })).toBe(false);
    expect(isPhaseFlagOn("blocks", { shippedPhase: 4 })).toBe(true);
    expect(isPhaseFlagOn("studio", { shippedPhase: 4 })).toBe(false);
    expect(isPhaseFlagOn("studio", { shippedPhase: 5 })).toBe(true);
    expect(isPhaseFlagOn("pricing", { shippedPhase: 5 })).toBe(false);
    expect(isPhaseFlagOn("pricing", { shippedPhase: 6 })).toBe(true);
  });

  it("refuses unknown phase flags", () => {
    expect(() => isPhaseFlagOn("nope" as never)).toThrow(/Unknown phase flag/);
  });

  it("reads a shipped phase override from the environment", () => {
    expect(phaseContextFromEnv({})).toEqual({ shippedPhase });
    expect(phaseContextFromEnv({ KOLAM_SHIPPED_PHASE: "6" })).toEqual({ shippedPhase: 6 });
    expect(() => phaseContextFromEnv({ KOLAM_SHIPPED_PHASE: "13" })).toThrow(/KOLAM_SHIPPED_PHASE/);
    expect(() => phaseContextFromEnv({ KOLAM_SHIPPED_PHASE: "two" })).toThrow(
      /KOLAM_SHIPPED_PHASE/,
    );
  });

  it("maps every phase to the wave that makes it public", () => {
    for (const phase of phases) expect(phaseWaves[phase]).toMatch(/^W[1-9]$/);
    for (const flag of Object.values(phaseFlags)) expect(phases).toContain(flag.phase);
  });
});
