/**
 * How a component's states sheet lays its panels out in the docs preview: by the width it has,
 * not the window's. A sheet is a grid of panels drawn for its own width (`max-w-3xl` and two
 * columns, `max-w-5xl` and four …). Narrower than that, it keeps as many columns as fit at the
 * panels' drawn width and stacks the rest, down to one column, so no panel is squeezed below the
 * size it was drawn at. At its own width or wider it is left exactly as drawn.
 */

/** The sheet widths, as Tailwind's `max-w-*` sizes, in rem. */
const sheetWidths = { xl: 36, "3xl": 48, "4xl": 56, "5xl": 64 } as const;

/** The column counts a sheet is drawn with. */
const columnCounts = [2, 3, 4] as const;

/** The gap between panels, `gap-4`, in rem. */
const gap = 1;

/** The attribute on the container the sheet renders in. */
export const statesSheetAttribute = "data-states-sheet";

/** A panel's drawn width on a sheet `width` rem wide with `columns` columns, in rem. */
export function panelWidth(width: number, columns: number): number {
  return Math.round(((width - (columns - 1) * gap) / columns) * 100) / 100;
}

/** The style rules, scoped to the sheet's container, for every sheet width and column count. */
export function statesLayoutCss(): string {
  const container = `[${statesSheetAttribute}]`;
  const rules = [`${container} { container-type: inline-size; }`];
  for (const [size, width] of Object.entries(sheetWidths)) {
    for (const columns of columnCounts) {
      const sheet = `${container} > .grid.max-w-${size}.grid-cols-${columns}`;
      const panel = panelWidth(width, columns);
      rules.push(
        `@container (width < ${width}rem) {`,
        `  ${sheet} { grid-template-columns: repeat(auto-fill, minmax(min(100%, ${panel}rem), 1fr)); }`,
        // A panel drawn across several columns takes the full row once the columns change.
        `  ${sheet} > [class*="col-span-"] { grid-column: 1 / -1; }`,
        "}",
      );
    }
  }
  return rules.join("\n");
}
