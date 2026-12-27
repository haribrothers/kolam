// @vitest-environment jsdom
import type { EffectPreset } from "@kolamui/schema";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { PlaygroundControl } from "@/lib/live-playground/controls";
import { playgroundVariants } from "@/lib/live-playground/variants";
import { edgeGlowHomes } from "../../../../../packages/ui/src/edge-glow/presets";
import { usePlaygroundState } from "./use-playground-state";

const variants = playgroundVariants["edge-glow"];
const controls: PlaygroundControl[] = [
  { prop: "group", label: "One light for all", group: "Light", control: "toggle", default: false },
];
const presets: EffectPreset[] = [
  { name: "passing-lamp", label: "Passing lamp", values: {} },
  { name: "lamp-row", label: "Lamp row", values: { group: true } },
];
const themes = [{ id: "kolam", name: "Kolam" }];
const open = (address = "/effects/edge-glow") => {
  window.history.replaceState(null, "", address);
  return renderHook(() => usePlaygroundState({ controls, presets, variants, themes })).result;
};
beforeEach(() => {
  window.matchMedia = (() => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
});
afterEach(() => cleanup());

describe("US-MOT-31 the edge glow's playground", () => {
  it("starts each shape from the preset made for it", () => {
    expect(variants?.presets).toEqual(edgeGlowHomes);
  });

  it("opens with one light for all the cards, with nothing added to the address", () => {
    const state = open();
    expect(state.current.applied).toEqual({ group: true });
    expect(state.current.preset).toBe("lamp-row");
    expect(window.location.search).toBe("");
  });

  it("keeps the item's own defaults in the address, and Reset goes back to the opening preset", () => {
    const state = open();
    act(() => state.current.choosePreset("passing-lamp"));
    expect(window.location.search).toBe("?preset=passing-lamp");
    expect(open("/effects/edge-glow?preset=passing-lamp").current.applied).toEqual({
      group: false,
    });
    act(() => state.current.resetValues());
    expect(state.current.applied).toEqual({ group: true });
  });
});
