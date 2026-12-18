import { expect, type Locator, type Page } from "@playwright/test";

/** A block alone on its preview page at a width, hydrated. */
export async function openBlock(
  page: Page,
  name: string,
  { width = 1280, query = "" }: { width?: number; query?: string } = {},
): Promise<Locator> {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(`/preview/${name}${query}`);
  await expect(page.locator("main[data-ready]")).toBeVisible();
  return page.locator(`[data-slot="${name}"]`);
}

/** Where an element is, with its far edges. */
export async function place(found: Locator) {
  const box = await found.boundingBox();
  if (!box) throw new Error("It isn't on the page.");
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
}

/** How many columns and rows the elements stand in, by where each starts. */
export async function gridOf(found: Locator) {
  const starts = await found.evaluateAll((elements) =>
    elements.map((el) => {
      const { left, top } = el.getBoundingClientRect();
      return [Math.round(left), Math.round(top)] as const;
    }),
  );
  return {
    columns: new Set(starts.map(([left]) => left)).size,
    rows: new Set(starts.map(([, top]) => top)).size,
  };
}

/** Whether an element's own background is dark, whatever mode the page around it is in. */
export const isDark = (found: Locator) =>
  found.evaluate((el) => {
    const probe = document.createElement("canvas").getContext("2d");
    if (!probe) throw new Error("There is no canvas to read colours with.");
    probe.fillStyle = getComputedStyle(el).backgroundColor;
    probe.fillRect(0, 0, 1, 1);
    const [r = 255, g = 255, b = 255, alpha] = probe.getImageData(0, 0, 1, 1).data;
    return alpha === 255 && Math.max(r, g, b) < 64;
  });

/** The contrast of an element's text with the first solid background behind it. */
export const contrastOf = (found: Locator) =>
  found.evaluate((el) => {
    const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!canvas) throw new Error("There is no canvas to read colours with.");
    const read = (colour: string) => {
      canvas.clearRect(0, 0, 1, 1);
      canvas.fillStyle = colour;
      canvas.fillRect(0, 0, 1, 1);
      return [...canvas.getImageData(0, 0, 1, 1).data] as [number, number, number, number];
    };
    const light = ([r, g, b]: [number, number, number, number]) => {
      const [x, y, z] = [r, g, b].map((part) => {
        const share = part / 255;
        return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
      }) as [number, number, number];
      return 0.2126 * x + 0.7152 * y + 0.0722 * z;
    };
    let behind: Element | null = el;
    while (behind && read(getComputedStyle(behind).backgroundColor)[3] < 255) {
      behind = behind.parentElement;
    }
    if (!behind) throw new Error("Nothing solid is behind the text.");
    const pair = [
      light(read(getComputedStyle(el).color)),
      light(read(getComputedStyle(behind).backgroundColor)),
    ];
    return (Math.max(...pair) + 0.05) / (Math.min(...pair) + 0.05);
  });
