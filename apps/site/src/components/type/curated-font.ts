/** Fonts the whole site already loads, so a page never adds them again. */
const siteFonts = new Set(["geist", "geist-mono"]);

/** Adds a font stylesheet to the page once. */
export function addStylesheet(href: string, kind: "self" | "google") {
  if (document.querySelector(`link[data-type-font][href="${CSS.escape(href)}"]`)) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  link.dataset.typeFont = kind;
  document.head.append(link);
}

/**
 * Loads a curated font by its id from the site itself (`/type-fonts/<id>.css`), once. Each
 * @font-face rule has a unicode range, so the browser fetches only the files for the letters on
 * the page.
 */
export function loadCuratedFont(id: string) {
  if (!siteFonts.has(id) && /^[a-z0-9-]+$/.test(id)) {
    addStylesheet(`/type-fonts/${id}.css`, "self");
  }
}
