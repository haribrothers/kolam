// @vitest-environment node
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../", import.meta.url));
const packImport =
  /from\s+["'](?:lucide-react|@phosphor-icons\/react|@tabler\/icons-react|@heroicons\/react|@remixicon\/react|@hugeicons\/[a-z-]+)(?:\/[^"']*)?["']/;

async function sourceFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await sourceFiles(full)));
    else if (/\.[jt]sx?$/.test(entry.name)) files.push(full);
  }
  return files;
}

describe("US-ICN-04 icon packs", () => {
  it("no Kolam component imports an icon pack directly; icons come through @kolamui/icons", async () => {
    const offenders: string[] = [];
    for (const folder of ["src", "lib", "effects", "blocks"]) {
      for (const file of await sourceFiles(path.join(root, folder))) {
        if (packImport.test(await readFile(file, "utf8")))
          offenders.push(path.relative(root, file));
      }
    }
    expect(offenders).toEqual([]);
  });
});

/**
 * The inline SVGs a component may still draw: drawings that aren't icons, so no pack has them.
 * Every other mark comes from the project's Icon, so `kolam icons use` changes it.
 */
const drawingsThatArentIcons: Record<string, number> = {
  // Loading spinners: a faint track and a turning arc.
  "autocomplete/base-ui.tsx": 1,
  "button/button.tsx": 1,
  "spinner/spinner.tsx": 1,
  "toast/base-ui.tsx": 1,
  "toast/radix.tsx": 1,
  "tree-view/tree-view.tsx": 1,
  // The radio item's filled dot, a selection mark like the radio group's.
  "dropdown-menu/base-ui.tsx": 1,
  "dropdown-menu/radix.tsx": 1,
  // The empty state's spot art, and the spot illustrations.
  "empty-state/empty-state.tsx": 4,
  "illustration/illustration.tsx": 1,
  // Kolam line drawings, drawn on stroke by stroke.
  "kolam-check/kolam-check.tsx": 1,
  "kolam-pattern/kolam-pattern.tsx": 1,
  "kolam-spinner/kolam-spinner.tsx": 1,
  // Backgrounds: rangoli and kolam drawings, a map's contour lines, the lines between two elements, film grain and a repeated tile.
  "fluid/fluid.tsx": 1,
  "rangoli-bloom/rangoli-bloom.tsx": 1,
  "rangoli-mandala/rangoli-mandala.tsx": 1,
  "kolam-border/kolam-border.tsx": 1,
  "contour-lines/contour-lines.tsx": 1,
  "beam-lines/beam-lines.tsx": 1,
  "grain/grain.tsx": 1,
  "pattern/pattern.tsx": 1,
  // The popover's pointer, filled with the popup's surface.
  "popover/base-ui.tsx": 1,
  "popover/radix.tsx": 1,
  // An edge glow that follows an outline of the Dev's own, and a foil card's printed patterns.
  "edge-glow/edge-glow.tsx": 1,
  "foil-card/foil-card.tsx": 1,
  // The line of pulli dots that orbiting items follow.
  "orbit/orbit.tsx": 1,
  // Feedback and controls drawn as kolam art or as the control itself: a kolam glyph, the undo
  // ring and the dial's face, an icon toggle's halo, a slide's kolam dot and sling tether, and a
  // field drawn along an arc.
  "kolam-status/kolam-status.tsx": 1,
  "undo-action/undo-action.tsx": 1,
  "dial/dial.tsx": 1,
  "icon-toggle/icon-toggle.tsx": 1,
  "slide-to-confirm/slide-to-confirm.tsx": 2,
  "arc-input/arc-input.tsx": 1,
  // Text along a circle or a curve, letters drawn as outlines, and a kolam line under a word.
  "kolam-underline/kolam-underline.tsx": 1,
  "text-along-path/text-along-path.tsx": 1,
  "text-ring/text-ring.tsx": 1,
  "text-trace/text-trace.tsx": 1,
  // The progress ring, drawn to the value.
  "progress/base-ui.tsx": 1,
  "progress/radix.tsx": 1,
  // The filter that bends what is under the lens.
  "zoom-lens/zoom-lens.tsx": 1,
  // The outlines of a logo's words, for the pen to draw.
  "logo-light/logo-light.tsx": 1,
  // A kolam in 3D as its flat drawing, a hanging badge's kolam and still clip, and the two shapes
  // particles make by themselves.
  "kolam-3d/kolam-3d.tsx": 1,
  "badge-swing/badge-swing.tsx": 2,
  "particle-morph/styles.ts": 1,
  // The kolam line that runs along a helix of pictures.
  "helix-gallery/helix-gallery.tsx": 1,
};

const isComponentSource = (file: string) => !/\.(test|demo|states)\.tsx?$/.test(file);

describe("US-ICN-04 components", () => {
  it("draw every icon through the project's Icon; only drawings that aren't icons stay inline", async () => {
    const src = path.join(root, "src");
    const inline: Record<string, number> = {};
    for (const file of (await sourceFiles(src)).filter(isComponentSource)) {
      const count = (await readFile(file, "utf8")).match(/<svg\b/g)?.length ?? 0;
      if (count > 0) inline[path.relative(src, file).split(path.sep).join("/")] = count;
    }
    expect(inline).toEqual(drawingsThatArentIcons);
  });

  it('lists "icon" in uses for every component that draws one', async () => {
    const missing = new Set<string>();
    for (const file of (await sourceFiles(path.join(root, "src"))).filter(isComponentSource)) {
      if (!(await readFile(file, "utf8")).includes('from "../icon"')) continue;
      const item = JSON.parse(await readFile(path.join(path.dirname(file), "item.json"), "utf8"));
      if (!item.uses?.includes("icon")) missing.add(item.name);
    }
    expect([...missing]).toEqual([]);
  });
});
