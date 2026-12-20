import { describe, expect, it } from "vitest";
import { playgroundVariants } from "@/lib/live-playground/variants";
import { lampRingsHomes } from "../../../../../packages/ui/src/lamp-rings/presets";

describe("US-MOT-70 the playground of the lamp rings", () => {
  it("starts each motion from the preset made for it", () => {
    expect(playgroundVariants["lamp-rings"]?.presets).toEqual(lampRingsHomes);
  });
});
