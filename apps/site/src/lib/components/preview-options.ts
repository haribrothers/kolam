import { tokens } from "@kolamui/tokens";

/** A theme a component preview can switch to. */
export interface PreviewTheme {
  id: string;
  /** The display name `kolam theme list` shows, such as "Neel". */
  name: string;
  /** False for light-only themes such as high contrast. */
  dark: boolean;
}

/** The free built-in themes, in `kolam theme list` order. */
export const previewThemes: readonly PreviewTheme[] = tokens.themes.builtIn
  .filter((theme) => theme.tier === "free")
  .map((theme) => ({ id: theme.id, name: theme.name, dark: theme.id !== "high-contrast" }));

/** Themes kolam.css doesn't carry, so a preview adds them as scoped blocks. */
export const scopedPreviewThemes: readonly string[] = previewThemes
  .map((theme) => theme.id)
  .filter((id) => id !== "kolam" && id !== "high-contrast");

/**
 * The Theme select's themes on an animation page: the free built-in ones. High contrast is a mode
 * of its own there.
 */
export const playgroundThemes: readonly { id: string; name: string }[] = previewThemes
  .filter((theme) => theme.id !== "high-contrast")
  .map(({ id, name }) => ({ id, name }));
