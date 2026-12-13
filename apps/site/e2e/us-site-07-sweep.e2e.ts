import { expect, test } from "@playwright/test";
import { headerLinks, headerNav } from "../src/lib/site-nav";
import { layoutFaults, openSettled, sweepWidths } from "./support/layout-sweep";

// Every top-level site page at a phone, tablet, small laptop and desktop width: the page never
// scrolls sideways, no text or control is cut off, and sections line up with the page width.
// The same checks sweep the docs (us-site-11-sweep).

/** The pages outside the docs that this build serves: home, the header's pages, the rest. */
const headerPages = headerLinks(headerNav(undefined, "staging"))
  .map((link) => link.href)
  .filter((href) => href.startsWith("/") && !href.startsWith("/docs"))
  // pending: /data/charts lands with the charts gallery
  .filter((href) => href !== "/data/charts");
const pages = [
  ...new Set([
    "/",
    ...headerPages,
    "/changelog",
    "/roadmap",
    "/showcase",
    "/legal/terms",
    "/legal/privacy",
    "/legal/licence",
  ]),
];

/** A site page's own layout (SitePage); home and the legal pages have none and skip that check. */
const column = 'main[data-slot="site-page"]';

for (const width of sweepWidths) {
  test.describe(`US-SITE-07 site page layout at ${width} px`, () => {
    test.use({ viewport: { width, height: 900 } });

    for (const path of pages) {
      test(`${path}`, async ({ page }) => {
        await openSettled(page, path);
        const faults = await layoutFaults(page, column);
        expect(faults, faults.join("\n")).toEqual([]);
      });
    }
  });
}
