import { describe, expect, it } from "vitest";
import { playgroundVariants } from "@/lib/live-playground/variants";
import { lightCorridorHomes } from "../../../../../packages/ui/src/light-corridor/presets";
import { scanSweepHomes } from "../../../../../packages/ui/src/scan-sweep/presets";
import { spectrumHomes } from "../../../../../packages/ui/src/spectrum/presets";

describe("US-MOT-54 the playgrounds of the light and scan backgrounds", () => {
  it("start each style from the preset made for it", () => {
    expect(playgroundVariants.spectrum?.presets).toEqual(spectrumHomes);
    expect(playgroundVariants["scan-sweep"]?.presets).toEqual(scanSweepHomes);
    expect(playgroundVariants["light-corridor"]?.presets).toEqual(lightCorridorHomes);
  });
});
