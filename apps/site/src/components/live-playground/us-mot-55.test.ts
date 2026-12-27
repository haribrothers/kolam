import { describe, expect, it } from "vitest";
import { playgroundVariants, variantControls } from "@/lib/live-playground/variants";
import { contourLinesHomes } from "../../../../../packages/ui/src/contour-lines/presets";
import { glyphFieldHomes } from "../../../../../packages/ui/src/glyph-field/presets";

describe("US-MOT-55 the playgrounds of contour lines and glyph field", () => {
  it("start each view and style from the preset made for it", () => {
    expect(playgroundVariants["contour-lines"]?.presets).toEqual(contourLinesHomes);
    expect(playgroundVariants["glyph-field"]?.presets).toEqual(glyphFieldHomes);
  });

  it("offer only the controls the view or the style uses", () => {
    const control = (prop: string) =>
      ({ prop, label: prop, control: "text", default: "" }) as Parameters<
        typeof variantControls
      >[1][number];
    const shown = (item: string, values: Record<string, string>, props: string[]) =>
      variantControls(playgroundVariants[item], props.map(control), values).map(({ prop }) => prop);
    expect(shown("contour-lines", { view: "map" }, ["lines", "elevation"])).toEqual(["lines"]);
    expect(shown("glyph-field", { style: "neon" }, ["size", "sway", "shape"])).toEqual([
      "size",
      "sway",
    ]);
  });
});
