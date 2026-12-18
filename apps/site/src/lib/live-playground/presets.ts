import type { EffectPreset } from "@kolamui/schema";
import { type ControlValues, defaultValues, type PlaygroundControl } from "./controls.ts";

/**
 * An item's named presets in its playground. The first preset is the item's defaults. The code and
 * the address are written against a starting preset: its name, unless it is the first, then only
 * what differs from it.
 */

/** The query parameter, and the prop, a preset is named by. */
export const presetParam = "preset";

/** What a setup is written against: a preset's values and, unless it is the first, its name. */
export interface PresetBase {
  name?: string;
  values: ControlValues;
}

/** Every control's value under a preset: the defaults with what the preset changes. */
export function presetValues(
  controls: readonly PlaygroundControl[],
  preset: EffectPreset | undefined,
): ControlValues {
  return { ...defaultValues(controls), ...preset?.values };
}

/** The preset of this name, or the first for a name the item doesn't have. */
export function presetNamed(
  presets: readonly EffectPreset[],
  name: string | null | undefined,
): EffectPreset | undefined {
  return presets.find((preset) => preset.name === name) ?? presets[0];
}

/** The preset whose values these are, or undefined when the setup is the reader's own. */
export function matchPreset(
  controls: readonly PlaygroundControl[],
  presets: readonly EffectPreset[],
  values: ControlValues,
): EffectPreset | undefined {
  return presets.find((preset) => {
    const wanted = presetValues(controls, preset);
    return controls.every((control) => values[control.prop] === wanted[control.prop]);
  });
}

/** What the code and the address of a setup that started from `preset` are written against. */
export function presetBase(
  controls: readonly PlaygroundControl[],
  presets: readonly EffectPreset[],
  preset: EffectPreset | undefined,
): PresetBase {
  return {
    ...(preset && preset !== presets[0] ? { name: preset.name } : {}),
    values: presetValues(controls, preset),
  };
}
