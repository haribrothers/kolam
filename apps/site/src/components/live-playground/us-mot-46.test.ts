import { describe, expect, it } from "vitest";
import { playgroundVariants } from "@/lib/live-playground/variants";
import { emberFieldHomes } from "../../../../../packages/ui/src/ember-field/presets";
import { kolamFlowHomes } from "../../../../../packages/ui/src/kolam-flow/presets";

describe("US-MOT-46 the playgrounds of the flowing shaders", () => {
  it("start each style from the preset made for it", () => {
    expect(playgroundVariants["kolam-flow"]?.presets).toEqual(kolamFlowHomes);
    expect(playgroundVariants["ember-field"]?.presets).toEqual(emberFieldHomes);
  });
});
