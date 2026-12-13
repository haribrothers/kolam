"use client";

import { useEffect } from "react";
import { googleStylesheetUrl } from "@/lib/google-fonts";
import type { TypeFont } from "@/lib/type-page";

/** Fonts the whole site already loads, so the page never adds them again. */
const siteFonts = new Set(["geist", "geist-mono"]);

/** Adds a stylesheet to the page once. */
function addStylesheet(href: string, kind: "self" | "google") {
  if (document.querySelector(`link[data-type-font][href="${CSS.escape(href)}"]`)) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  link.dataset.typeFont = kind;
  document.head.append(link);
}

/**
 * Loads a font the first time the page shows it. A curated font's stylesheet comes from the site
 * itself (`/type-fonts/<id>.css`); a family picked in browse mode comes from Google, which only
 * the Type page's policy allows. Each @font-face rule has a unicode range, so the browser fetches
 * only the files for the letters on the page.
 */
export function loadTypeFont(font: TypeFont) {
  if (font.source === "google") addStylesheet(googleStylesheetUrl(font.family), "google");
  else if (!siteFonts.has(font.id)) addStylesheet(`/type-fonts/${font.id}.css`, "self");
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
