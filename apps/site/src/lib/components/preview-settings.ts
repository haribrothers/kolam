/**
 * The theme, mode, primitives and look a reader picks on the component index and pages, whether
 * the Customise rail is open and which of its tabs, and the device and zoom the preview shows.
 * They are kept in the browser so every component page opens with the same choices. Props are
 * never kept: they start from the defaults on every page.
 */

export type PreviewPrimitives = "base-ui" | "radix";

/** The built-in looks a preview can be drawn in, in the order the look tiles show them. */
export const previewLooks = ["flat", "glass", "brutal", "material", "enterprise"] as const;
export type PreviewLook = (typeof previewLooks)[number];

/** Each look's name on its tile. */
export const previewLookNames: Readonly<Record<PreviewLook, string>> = {
  flat: "Flat",
  glass: "Glass",
  brutal: "Brutal",
  material: "Material",
  enterprise: "Enterprise",
};

export function isPreviewLook(value: unknown): value is PreviewLook {
  return typeof value === "string" && (previewLooks as readonly string[]).includes(value);
}

/** The Customise rail beside the preview from 640 px: open, or folded to a strip at the edge. */
export type PreviewRail = "open" | "closed";

/** The device the preview is drawn on from 640 px: the stage's width, or a tablet or phone frame. */
export const previewDevices = ["desktop", "tablet", "phone"] as const;
export type PreviewDevice = (typeof previewDevices)[number];

/** A framed device scaled to fit the stage, or at its true size with the stage scrolling round it. */
export type PreviewZoom = "fit" | "100";

/** The rail's tabs: Style (theme, look, mode, device, primitives) and Props. */
export type PreviewRailTab = "style" | "props";

export interface PreviewSettings {
  theme: string;
  mode: "light" | "dark";
  primitives: PreviewPrimitives;
  look: PreviewLook;
  rail: PreviewRail;
  device: PreviewDevice;
  zoom: PreviewZoom;
  railTab: PreviewRailTab;
}

export const previewSettingsKey = "kolam-docs-preview";

export const defaultPreviewSettings: PreviewSettings = {
  theme: "kolam",
  mode: "light",
  primitives: "base-ui",
  look: "flat",
  rail: "open",
  device: "desktop",
  zoom: "fit",
  railTab: "style",
};

/** Reads stored choices, keeping the default for anything missing or not understood. */
export function parsePreviewSettings(raw: string | null | undefined): PreviewSettings {
  let value: Record<string, unknown> = {};
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (parsed && typeof parsed === "object") value = parsed as Record<string, unknown>;
  } catch {
    // A broken value falls back to the defaults.
  }
  return {
    theme:
      typeof value.theme === "string" && /^[a-z0-9-]+$/.test(value.theme)
        ? value.theme
        : defaultPreviewSettings.theme,
    mode: value.mode === "dark" ? "dark" : "light",
    primitives: value.primitives === "radix" ? "radix" : "base-ui",
    // An unknown or missing look reads as Flat.
    look: isPreviewLook(value.look) ? value.look : defaultPreviewSettings.look,
    // The rail is open unless the reader folded it.
    rail: value.rail === "closed" ? "closed" : "open",
    device: (previewDevices as readonly unknown[]).includes(value.device)
      ? (value.device as PreviewDevice)
      : defaultPreviewSettings.device,
    zoom: value.zoom === "100" ? "100" : "fit",
    railTab: value.railTab === "props" ? "props" : "style",
  };
}

export function readPreviewSettings(): PreviewSettings {
  try {
    return parsePreviewSettings(window.localStorage.getItem(previewSettingsKey));
  } catch {
    return defaultPreviewSettings;
  }
}

export function writePreviewSettings(settings: PreviewSettings): void {
  try {
    window.localStorage.setItem(previewSettingsKey, JSON.stringify(settings));
  } catch {
    // Storage can be blocked; the choice then lasts for this page only.
  }
}

/** The query prefix of an example's props on the preview route, as in `p.required=true`. */
export const propParamPrefix = "p.";

/**
 * What the preview route shows: the example as written, or one instance of the component, its
 * playground, with the props set on the Props tab.
 */
export type PreviewView = "example" | "single";

/**
 * The preview route for one example of a component, as the frame first loads it. Kolam, light,
 * Base UI, Flat and the example view are left out; props go only with the single instance, and
 * the caller leaves out the ones at their defaults.
 */
export function previewUrl(
  name: string,
  options: Partial<Pick<PreviewSettings, "theme" | "mode" | "primitives" | "look">> & {
    example?: string | undefined;
    view?: PreviewView | undefined;
    props?: Readonly<Record<string, string | number | boolean>> | undefined;
  },
): string {
  const params = new URLSearchParams();
  if (options.example && options.example !== "default") params.set("example", options.example);
  if (options.theme && options.theme !== "kolam") params.set("theme", options.theme);
  if (options.mode === "dark") params.set("mode", "dark");
  if (options.primitives === "radix") params.set("primitives", "radix");
  if (options.look && options.look !== "flat") params.set("look", options.look);
  if (options.view === "single") {
    params.set("view", "single");
    for (const [prop, value] of Object.entries(options.props ?? {})) {
      params.set(`${propParamPrefix}${prop}`, String(value));
    }
  }
  const query = params.toString();
  return `/preview/${name}${query ? `?${query}` : ""}`;
}
