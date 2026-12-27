// @vitest-environment jsdom
import type { EffectPreset } from "@kolamui/schema";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { playgroundCode } from "@/lib/live-playground/code";
import type { PlaygroundControl } from "@/lib/live-playground/controls";
import { playgroundVariants, variantControls } from "@/lib/live-playground/variants";
import { usePlaygroundState } from "./use-playground-state";

beforeEach(() => {
  window.history.replaceState(null, "", "/backgrounds/fluid/playground");
  window.matchMedia = (() => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
});
afterEach(() => cleanup());

const themes = [{ id: "kolam" }];
const options = ["ether", "molten", "heat"].map((value) => ({ value, label: value }));
const number = (prop: string, value: number): PlaygroundControl => ({
  prop,
  label: prop,
  control: "slider",
  min: 0,
  max: 5,
  step: 0.1,
  default: value,
});
const controls: PlaygroundControl[] = [
  { prop: "look", label: "Look", control: "select", default: "ether", options },
  number("glow", 0.5),
  number("threadWidth", 1),
  number("persistence", 0.6),
];
const presets: EffectPreset[] = [
  { name: "lotus-pond", label: "Lotus pond", values: {} },
  { name: "lamp-oil", label: "Lamp oil", values: { look: "molten", glow: 0.6 } },
  { name: "summer-road", label: "Summer road", values: { look: "heat" } },
];
const variants = playgroundVariants.fluid;
const open = () =>
  renderHook(() => usePlaygroundState({ controls, presets, variants, themes })).result;
const shown = (values: Parameters<typeof variantControls>[2]) =>
  variantControls(variants, controls, values).map((control) => control.prop);

describe("US-MOT-57 a playground whose item has looks of its own", () => {
  it("offers only the controls the look uses, and every control of any other item", () => {
    expect(shown({ look: "ether" })).toEqual(["look", "glow", "persistence"]);
    expect(shown({ look: "molten" })).toEqual(["look", "glow", "threadWidth"]);
    expect(variantControls(undefined, controls, {})).toBe(controls);
  });

  it("starts another look from the preset made for it, and keeps it in the address", async () => {
    const state = open();
    act(() => state.current.setValue("persistence", 0.9));
    act(() => state.current.setValue("look", "molten"));
    expect(state.current.preset).toBe("lamp-oil");
    expect(state.current.applied).toMatchObject({ look: "molten", glow: 0.6, persistence: 0.6 });
    await waitFor(() => expect(window.location.search).toBe("?preset=lamp-oil"));
    act(() => state.current.setValue("threadWidth", 2));
    const { applied, base } = state.current;
    expect(
      playgroundCode(
        { element: "Fluid", importFrom: "fluid" },
        variantControls(variants, controls, applied),
        applied,
        base,
      ),
    ).toContain('<Fluid preset="lamp-oil" threadWidth={2} />');
  });

  it("opens an address that names only a look with that look's own preset", async () => {
    window.history.replaceState(null, "", "/backgrounds/fluid/playground?look=molten");
    const state = open();
    await waitFor(() => expect(state.current.preset).toBe("lamp-oil"));
    expect(state.current.applied.glow).toBe(0.6);
  });
});
