import * as content from "./gallery-content.ts";
import type { CodeSource } from "./live-playground/code.ts";

/**
 * What each carousel's, gallery's and scroll effect's code writes around its controls: the content
 * its playground shows, read from the content the preview itself uses.
 */

type Extra = Pick<CodeSource, "declarations" | "fixed" | "children">;

const list = (name: string, rows: readonly object[]) =>
  `const ${name} = [\n${rows
    .map(
      (row) =>
        `  { ${Object.entries(row)
          .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
          .join(", ")} },`,
    )
    .join("\n")}\n]`;

export const galleryCode: Readonly<Record<string, Extra>> = {
  "ring-carousel": {
    declarations: list("walks", content.walks),
    fixed: ["items={walks}", 'label="A year of walks"'],
  },
  "cover-rail": {
    declarations: list("records", content.records),
    fixed: ["items={records}", 'label="New records"', "defaultIndex={3}"],
  },
  "depth-rail": {
    declarations: list("stays", content.stays),
    fixed: ["items={stays}", 'label="Places to stay"'],
  },
  orbit: {
    declarations: list(
      "tools",
      content.tools.map(({ id, label }) => ({
        label,
        src: `/logos/${id}.svg`,
        href: `/with/${id}`,
      })),
    ),
    fixed: ["items={tools}", 'label="Works with"', "center={<Logo />}"],
  },
  "marquee-wall": {
    declarations: list("photos", content.photos),
    fixed: ["items={photos}", 'label="Photos from the road"'],
  },
  "expanding-row": {
    declarations: list("houses", content.houses),
    fixed: ["items={houses}", 'label="Houses to stay in"'],
  },
  "masonry-grid": {
    declarations: list("prints", content.prints),
    fixed: ["items={prints}", 'label="Prints for sale"'],
  },
  "scroll-progress": { fixed: [] },
  "sticky-reveal": {
    declarations: list("steps", content.staySteps),
    fixed: ["steps={steps}"],
  },
};
