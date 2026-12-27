import type { ControlValues, PlaygroundControl } from "../live-playground/controls.ts";
import { propsFromSearch } from "./example-props.ts";
import {
  isPreviewLook,
  type PreviewSettings,
  previewDevices,
  propParamPrefix,
} from "./preview-settings.ts";

/**
 * A component playground's settings in an address, on its expanded page and on the way back from
 * it: the names the preview route takes, with the device beside them. Every stage setting is
 * written, at its default too, since the reader who opens the link may keep others in their
 * browser.
 */

export type LinkedSettings = Pick<
  PreviewSettings,
  "theme" | "mode" | "look" | "device" | "primitives" | "railTab"
>;

/** The parameters this module owns; the example's is `exampleParam`. */
const settingParams = ["theme", "look", "mode", "device", "primitives", "view"] as const;

/** True for a parameter that holds a setting: a stage setting or a prop, not the example. */
export const isSettingParam = (key: string) =>
  (settingParams as readonly string[]).includes(key) || key.startsWith(propParamPrefix);

/** The settings as query parameters, the changed props last and only with the Props view. */
export function settingsQuery(
  settings: LinkedSettings,
  changed: ControlValues,
): [string, string][] {
  return [
    ["theme", settings.theme],
    ["look", settings.look],
    ["mode", settings.mode],
    ["device", settings.device],
    ["primitives", settings.primitives],
    ["view", settings.railTab === "props" ? "single" : "example"],
    ...(settings.railTab === "props"
      ? Object.entries(changed).map(([prop, value]): [string, string] => [
          `${propParamPrefix}${prop}`,
          String(value),
        ])
      : []),
  ];
}

/** The stage settings a query string gives; one the stage can't take is left out. */
export function settingsFromQuery(
  query: URLSearchParams,
  themes: readonly string[],
): Partial<LinkedSettings> {
  const found: Partial<LinkedSettings> = {};
  const theme = query.get("theme");
  if (theme !== null && themes.includes(theme)) found.theme = theme;
  const look = query.get("look");
  if (isPreviewLook(look)) found.look = look;
  const mode = query.get("mode");
  if (mode === "light" || mode === "dark") found.mode = mode;
  const device = previewDevices.find((entry) => entry === query.get("device"));
  if (device) found.device = device;
  const primitives = query.get("primitives");
  if (primitives === "base-ui" || primitives === "radix") found.primitives = primitives;
  const view = query.get("view");
  if (view === "single" || view === "example") {
    found.railTab = view === "single" ? "props" : "style";
  }
  return found;
}

/** The props a query string sets: each a prop with a control, holding a value the control takes. */
export function propsFromQuery(
  controls: readonly PlaygroundControl[],
  query: URLSearchParams,
): ControlValues {
  return propsFromSearch(controls, Object.fromEntries(query));
}
