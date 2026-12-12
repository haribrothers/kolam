/**
 * The theme, mode, primitives and look a reader picks on the component index and pages. They are
 * kept in the browser so every component page opens with the same choices. An example's props
 * are never kept: they start from the example's defaults on every page.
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

export interface PreviewSettings {
  theme: string;
  mode: "light" | "dark";
  primitives: PreviewPrimitives;
  look: PreviewLook;
}

export const previewSettingsKey = "kolam-docs-preview";

export const defaultPreviewSettings: PreviewSettings = {
  theme: "kolam",
  mode: "light",
  primitives: "base-ui",
  look: "flat",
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
 * The preview route for one example of a component. Flat is left out, as are props at their
 * defaults, which the caller leaves out of `props`.
 */
export function previewUrl(
  name: string,
  options: Partial<PreviewSettings> & {
    example?: string | undefined;
    width?: number | undefined;
    props?: Readonly<Record<string, string | number | boolean>> | undefined;
  },
): string {
  const params = new URLSearchParams();
  if (options.example && options.example !== "default") params.set("example", options.example);
  if (options.theme && options.theme !== "kolam") params.set("theme", options.theme);
  if (options.mode === "dark") params.set("mode", "dark");
  if (options.primitives === "radix") params.set("primitives", "radix");
  if (options.look && options.look !== "flat") params.set("look", options.look);
  if (options.width) params.set("width", String(options.width));
  for (const [prop, value] of Object.entries(options.props ?? {})) {
    params.set(`${propParamPrefix}${prop}`, String(value));
  }
  const query = params.toString();
  return `/preview/${name}${query ? `?${query}` : ""}`;
}
