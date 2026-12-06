/**
 * The theme, mode and primitives a reader picks on the component index and pages. They are kept
 * in the browser so every component page opens with the same choices.
 */

export type PreviewPrimitives = "base-ui" | "radix";

export interface PreviewSettings {
  theme: string;
  mode: "light" | "dark";
  primitives: PreviewPrimitives;
}

export const previewSettingsKey = "kolam-docs-preview";

export const defaultPreviewSettings: PreviewSettings = {
  theme: "kolam",
  mode: "light",
  primitives: "base-ui",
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

/** The preview route for one example of a component. */
export function previewUrl(
  name: string,
  options: Partial<PreviewSettings> & { example?: string | undefined; width?: number | undefined },
): string {
  const params = new URLSearchParams();
  if (options.example && options.example !== "default") params.set("example", options.example);
  if (options.theme && options.theme !== "kolam") params.set("theme", options.theme);
  if (options.mode === "dark") params.set("mode", "dark");
  if (options.primitives === "radix") params.set("primitives", "radix");
  if (options.width) params.set("width", String(options.width));
  const query = params.toString();
  return `/preview/${name}${query ? `?${query}` : ""}`;
}
