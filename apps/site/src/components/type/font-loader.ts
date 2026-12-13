"use client";

import { useEffect } from "react";
import { googleStylesheetUrl } from "@/lib/google-fonts";
import type { TypeFont } from "@/lib/type-page";
import { addStylesheet, loadCuratedFont } from "./curated-font";

/**
 * Loads a font the first time the page shows it. A curated font's stylesheet comes from the site
 * itself (`/type-fonts/<id>.css`); a family picked in browse mode comes from Google, which only
 * the Type page's policy allows.
 */
export function loadTypeFont(font: TypeFont) {
  if (font.source === "google") addStylesheet(googleStylesheetUrl(font.family), "google");
  else loadCuratedFont(font.id);
}

/** Loads each font once it is shown. */
export function useTypeFonts(fonts: readonly (TypeFont | undefined)[]) {
  useEffect(() => {
    for (const font of fonts) if (font) loadTypeFont(font);
  });
}

/** Loads a Google family's preview, limited to the letters of `text`. */
export function loadGooglePreview(family: string, text: string) {
  addStylesheet(googleStylesheetUrl(family, text), "google");
}
