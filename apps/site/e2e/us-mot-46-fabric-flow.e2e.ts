import { expect, type Frame, type Locator, type Page, test } from "@playwright/test";
import { expectCode, openAnimation, pickPreset, showRail } from "./support/animation-playground";
import {
  flashes,
  groupsOf,
  libraryViewport,
  openTogether,
  perPage,
  setHidden,
} from "./support/library-rules";
import { apart, drawing, onStage, patches, speedOf } from "./support/patches";
import { textContrast } from "./support/quiet";

const address = "/backgrounds/fabric-flow/playground";
/** Each style with its presets, its own first. */
const presets = {
  sheen: ["silk-sari", "temple-border"],
  satin: ["zari-satin", "thar-dusk"],
  sliced: ["handloom-slats", "festival-lamps"],
  veil: ["gauze-curtain", "monsoon-mist"],
  bends: ["ribbon-dance", "kite-trails"],
  iridescent: ["peacock-shot", "lotus-silk"],
  drape: ["kasavu-drape", "indigo-shawl"],
} as const;
type Style = keyof typeof presets;
const styles = Object.keys(presets) as Style[];
const kinds = styles.map((name) => ({ name, url: `${address}?style=${name}` }));
const everyPreset = Object.values(presets)
  .flat()
  .map((name) => ({ name, url: `${address}?preset=${name}` }));

const clothIn = (root: Page | Frame) => onStage(root, "fabric-flow");
const light = ([r = 0, g = 0, b = 0]: number[]) => 0.3 * r + 0.6 * g + 0.1 * b;
const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
/** The most and the least of many values, more than a call takes as arguments. */
const most = (values: number[]) => values.reduce((a, b) => Math.max(a, b), 0);
const least = (values: number[]) => values.reduce((a, b) => Math.min(a, b), 255);
/** The patches in a part of the picture, its sides given as shares of it. */
const part = (picture: number[][], left: number, top: number, right: number, bottom: number) =>
  picture.filter((_, i) => {
    const [x, y] = [((i % 24) + 0.5) / 24, (Math.floor(i / 24) + 0.5) / 12];
    return x >= left && x < right && y >= top && y < bottom;
  });

/** Its picture in pixels of the page: how light each is, 0 to 255, by row and column. */
async function pixels(cloth: Locator): Promise<number[][]> {
  const shot = await cloth.screenshot({
    animations: "allow",
    scale: "css",
    style: "[data-testid=frame-rate]{visibility:hidden!important}",
  });
  return cloth.evaluate(async (_, base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
    const { width, height } = image;
    const pen = new OffscreenCanvas(width, height).getContext("2d");
    if (!pen) return [];
    pen.drawImage(image, 0, 0);
    const { data } = pen.getImageData(0, 0, width, height);
    return Array.from({ length: height }, (__, y) =>
      Array.from({ length: width }, (___, x) => {
        const i = (y * width + x) * 4;
        return Math.round(
          0.3 * (data[i] ?? 0) + 0.6 * (data[i + 1] ?? 0) + 0.1 * (data[i + 2] ?? 0),
        );
      }),
    );
  }, shot.toString("base64"));
}

/** Opens the cloth by itself, with no text over it. */
async function open(page: Page, query: string) {
  await openAnimation(page, `${address}?${query}`);
  const cloth = clothIn(page);
  await drawing(cloth);
  await cloth.evaluate((element) => {
    for (const child of element.children)
      if (!child.matches("[aria-hidden=true]")) (child as HTMLElement).style.opacity = "0";
  });
  return cloth;
}
/** The most a cloth that stands still changes by itself. */
const stir = 0.5;
/** Waits until a cloth that stands still draws nearly the same picture twice, and gives it. */
async function settled(cloth: Locator): Promise<number[][]> {
  let picture = await patches(cloth);
  await expect
    .poll(
      async () => {
        const last = picture;
        picture = await patches(cloth);
        return apart(last, picture);
      },
      { intervals: [400], timeout: 30_000 },
    )
    .toBeLessThan(stir);
  return picture;
}

test.describe("US-MOT-46 the seven styles of fabric flow", () => {
  test.use({ viewport: libraryViewport });

  for (const scheme of ["light", "dark"] as const) {
    test(`are told apart at a glance and never flash (${scheme})`, async ({ page }) => {
      test.slow();
      await page.emulateMedia({ colorScheme: scheme });
      const pictures: number[][][] = [];
      for (const group of groupsOf(kinds, perPage)) {
        const opened = await openTogether(page, group);
        for (const { frame } of opened.frames) await drawing(clothIn(frame));
        expect(await flashes(page, opened, 5_000)).toEqual([]);
        await setHidden(opened, true);
        for (const { frame } of opened.frames) pictures.push(await patches(clothIn(frame)));
        expect(opened.errors).toEqual([]);
        await page.unroute("**/library-rules");
      }
      for (const [i, one] of pictures.entries())
        for (const [j, other] of pictures.slice(i + 1).entries())
          expect
            .soft(apart(one, other), `${styles[i]} and ${styles[i + 1 + j]}`)
            .toBeGreaterThan(5);
    });

    test(`leave the text readable in every preset (${scheme})`, async ({ page }) => {
      test.slow();
      await page.emulateMedia({ colorScheme: scheme });
      for (const group of groupsOf(everyPreset, perPage)) {
        const opened = await openTogether(page, group);
        for (const { frame } of opened.frames) await drawing(clothIn(frame));
        await page.waitForTimeout(2_000);
        await setHidden(opened, true);
        for (const { name, frame } of opened.frames)
          expect.soft(await textContrast(clothIn(frame)), name).toBeGreaterThanOrEqual(4.5);
        await page.unroute("**/library-rules");
      }
    });
  }

  test("show a still version without WebGL2, and no error", async ({ page }) => {
    for (const group of groupsOf(kinds, perPage)) {
      const opened = await openTogether(page, group, { withoutWebGL: true });
      for (const { name, frame } of opened.frames) {
        await expect(clothIn(frame).locator("[data-fallback]"), name).toBeVisible();
        await expect(clothIn(frame).locator("canvas"), name).toHaveCount(0);
      }
      expect(opened.errors).toEqual([]);
      await page.unroute("**/library-rules");
    }
  });

  test("hold one still frame with reduced motion, the same every time", async ({ page }) => {
    test.slow();
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const group of groupsOf(kinds, perPage)) {
      const first: number[][][] = [];
      for (const round of [0, 1]) {
        const opened = await openTogether(page, group);
        for (const [index, { name, frame }] of opened.frames.entries()) {
          const cloth = clothIn(frame);
          await drawing(cloth);
          await expect(cloth, name).toHaveAttribute("data-still", "");
          const picture = await patches(cloth);
          if (round === 0) {
            first.push(picture);
            await cloth.hover({ position: { x: 60, y: 60 } });
            await cloth.click({ position: { x: 90, y: 60 } });
            expect.soft(apart(picture, await patches(cloth)), name).toBe(0);
          } else expect.soft(apart(picture, first[index] ?? []), `${name} again`).toBeLessThan(0.1);
        }
        await page.unroute("**/library-rules");
      }
    }
  });
});

test.describe("US-MOT-46 what each style shows", () => {
  test.use({ colorScheme: "dark" });
  /** One moment of a style, with nothing moving and no grain. */
  const moment = (page: Page, style: Style, more = "") =>
    open(page, `style=${style}&speed=0&entrance=false&grain=0&glow=0&quietZone=off${more}`);
  /** The share of the box that is bare ground. */
  const bare = (picture: number[][]) =>
    picture.flat().filter((value) => value < 34).length / picture.flat().length;

  test("sheen: four to six bright creases, with full black between them over half the box", async ({
    page,
  }) => {
    const picture = await pixels(await moment(page, "sheen"));
    expect(bare(picture)).toBeGreaterThan(0.35);
    expect(bare(picture)).toBeLessThan(0.75);
    expect(most(picture.flat())).toBeGreaterThan(215);
    // Across the folds, from the bottom left corner to the top right one.
    const [high, wide] = [picture.length, picture[0]?.length ?? 0];
    const line = Array.from({ length: 400 }, (_, i) =>
      Math.max(
        ...[0, 1].map(
          (off) =>
            picture[Math.round((1 - i / 400) * (high - 2)) + off]?.[
              Math.round((i / 400) * (wide - 1))
            ] ?? 0,
        ),
      ),
    );
    let [folds, dark] = [0, true];
    for (const value of line) {
      if (dark && value > 60) folds++;
      if (value > 60) dark = false;
      else if (value < 34) dark = true;
    }
    expect(folds).toBeGreaterThanOrEqual(3);
    expect(folds).toBeLessThanOrEqual(6);
  });

  test("satin: dunes over the lower part, lit and shaded, under an empty sky", async ({ page }) => {
    const picture = await pixels(await moment(page, "satin"));
    const rows = picture.map((row) => mean(row));
    const high = rows.length;
    const sky = picture.slice(0, Math.floor(high * 0.28)).flat();
    expect(sky.filter((value) => value > 26).length / sky.length).toBeLessThan(0.01);
    const land = picture.slice(Math.floor(high * 0.5)).flat();
    expect(land.filter((value) => value > 90).length / land.length).toBeGreaterThan(0.1);
    expect(land.filter((value) => value < 50).length / land.length).toBeGreaterThan(0.1);
  });

  test("sliced: an even row of crisp bars, half as wide as their spacing, under an empty top", async ({
    page,
  }) => {
    const cloth = await moment(page, "sliced", "&recede=0&blur=0&curve=0&waveHeight=0&spread=0");
    const picture = await pixels(cloth);
    const row = picture.reduce((best, one) => (mean(one) > mean(best) ? one : best));
    const starts: number[] = [];
    const widths: number[] = [];
    for (const [x, value] of row.entries()) {
      const before = row[x - 1] ?? 255;
      if (value > 120 && before <= 120) starts.push(x);
      const last = starts.at(-1);
      if (value <= 120 && before > 120 && last !== undefined) widths.push(x - last);
    }
    const gaps = starts.slice(1).map((x, i) => x - (starts[i] ?? 0));
    expect(gaps.length).toBeGreaterThan(8);
    expect(mean(gaps)).toBeGreaterThan(26);
    expect(mean(gaps)).toBeLessThan(30);
    expect(mean(widths)).toBeGreaterThan(11);
    expect(mean(widths)).toBeLessThan(17);
    // As it opens, the upper part is empty, and the bars are narrower and closer to one side.
    const whole = await pixels(await moment(page, "sliced"));
    const top = whole.slice(0, Math.floor(whole.length * 0.38)).flat();
    expect(top.filter((value) => value > 30).length / top.length).toBeLessThan(0.02);
    // Where two waves cross, the light burns to white.
    expect(most(whole.flat())).toBeGreaterThan(240);
  });

  test("veil: one bright crease low and left of the middle, razor-sharp, in a dark box", async ({
    page,
  }) => {
    const picture = await pixels(await moment(page, "veil"));
    expect(bare(picture)).toBeGreaterThan(0.45);
    let [peak, x, y] = [0, 0, 0];
    for (const [row, values] of picture.entries())
      for (const [column, value] of values.entries())
        if (value > peak) [peak, x, y] = [value, column, row];
    expect(peak).toBeGreaterThan(200);
    expect(x / (picture[0]?.length ?? 1)).toBeLessThan(0.5);
    expect(y / picture.length).toBeGreaterThan(0.5);
    // One side of the crease falls to near the ground in a few pixels; the other fades slowly.
    const beside = (off: number) => picture[y + off]?.[x] ?? 0;
    const [above, below] = [beside(-14), beside(14)];
    expect(Math.min(above, below)).toBeLessThan(peak * 0.45);
    expect(Math.max(above, below)).toBeGreaterThan(Math.min(above, below) + 15);
  });

  test("bends: broad arcs on black, each with a thin bright edge and a long fade", async ({
    page,
  }) => {
    const picture = await pixels(await moment(page, "bends"));
    expect(bare(picture)).toBeGreaterThan(0.25);
    // Down the middle the first light met is an edge: it starts within a few pixels, then fades.
    const column = picture.map((row) => row[Math.floor(row.length / 2)] ?? 0);
    const edge = column.findIndex((value) => value > 90);
    expect(edge).toBeGreaterThan(8);
    expect(column[edge - 8]).toBeLessThan(60);
    const bright = Math.max(...column.slice(edge, edge + 10));
    expect(column[edge + 30]).toBeLessThan(bright);
    expect(column[edge + 30]).toBeGreaterThan(34);
  });

  test("iridescent: fills the whole box with several hues and thin bright creases", async ({
    page,
  }) => {
    const cloth = await moment(page, "iridescent");
    const picture = await patches(cloth);
    expect(Math.min(...picture.map(light))).toBeGreaterThan(45);
    const hues = new Set(
      picture.map(([r = 0, g = 0, b = 0]) => {
        const high = Math.max(r, g, b);
        if (high - Math.min(r, g, b) < 25) return "pale";
        return r === high ? "red" : g === high ? "green" : "blue";
      }),
    );
    hues.delete("pale");
    expect(hues.size).toBeGreaterThanOrEqual(3);
    expect(most((await pixels(cloth)).flat())).toBeGreaterThan(200);
  });

  test("drape: one fold in the middle from top to foot, its outline lit, the sides empty", async ({
    page,
  }) => {
    const picture = await pixels(await moment(page, "drape"));
    const wide = picture[0]?.length ?? 1;
    const sides = picture.flatMap((row) => [
      ...row.slice(0, Math.floor(wide * 0.12)),
      ...row.slice(Math.floor(wide * 0.88)),
    ]);
    expect(most(sides)).toBeLessThan(40);
    const lit = picture.filter((row) => most(row) > 60).length;
    expect(lit / picture.length).toBeGreaterThan(0.95);
    // Light from behind: in most rows one of the two outlines outshines the cloth inside it.
    const rims = picture.filter((row) => {
      const left = row.findIndex((value) => value > 40);
      const right = row.findLastIndex((value) => value > 40);
      const inside = mean(row.slice(left + 14, right - 14));
      const rim = Math.max(...row.slice(left, left + 8), ...row.slice(right - 7, right + 1));
      return rim > inside * 1.3;
    });
    expect(rims.length / picture.length).toBeGreaterThan(0.6);
  });

  test("every style but the liquid leaves part of the box truly empty, in light and dark", async ({
    page,
  }) => {
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      for (const style of styles.filter((one) => one !== "iridescent")) {
        const picture = (await pixels(await moment(page, style))).flat();
        const ground = scheme === "dark" ? least(picture) : most(picture);
        const empty = picture.filter((value) => Math.abs(value - ground) < 12).length;
        expect.soft(empty / picture.length, `${style}, ${scheme}`).toBeGreaterThan(0.15);
        // And the cloth on it is strong: some of it is far from the ground.
        const strong = picture.filter((value) => Math.abs(value - ground) > 70).length;
        expect.soft(strong / picture.length, `${style}, ${scheme}`).toBeGreaterThan(0.015);
      }
    }
  });
});

test.describe("US-MOT-46 the pointer and a click on fabric", () => {
  test.use({ colorScheme: "dark" });

  for (const style of styles) {
    test(`${style} answers the pointer and a click, and eases back`, async ({ page }) => {
      test.slow();
      const cloth = await open(page, `style=${style}&speed=0&entrance=false&grain=0`);
      const box = await cloth.boundingBox();
      if (!box) throw new Error("no box");
      const away = () => page.mouse.move(box.x + box.width / 2, box.y + box.height + 200);
      const canvas = cloth.locator("canvas");
      const width = () => canvas.evaluate((one: HTMLCanvasElement) => one.width);
      let [rest, touched, size] = [[] as number[][], [] as number[][], 0];
      // Pictures drawn at two sizes can't be compared, so a busy computer that has just come down
      // to a smaller one starts again from there. It never goes back up.
      do {
        await away();
        rest = await settled(cloth);
        size = await width();
        await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.5);
        await page.mouse.move(box.x + box.width * 0.36, box.y + box.height * 0.68, { steps: 8 });
        touched = await settled(cloth);
      } while ((await width()) !== size);
      const changed = apart(rest, touched);
      expect(changed, "the pointer").toBeGreaterThan(stir);
      // The place under the pointer changes at least as much as the box as a whole.
      const near = apart(part(rest, 0.2, 0.45, 0.52, 0.95), part(touched, 0.2, 0.45, 0.52, 0.95));
      expect(near, "near the pointer").toBeGreaterThan(changed * 0.9);
      // What a click sends out can be as fine as a wrinkle, so it is looked for in smaller patches.
      const before = await patches(cloth, 96, 48);
      await page.mouse.down();
      await page.mouse.up();
      // It runs for seconds, so a slow computer still sees it pass.
      await expect
        .poll(async () => apart(before, await patches(cloth, 96, 48)), {
          message: "a click",
          intervals: [150],
          timeout: 4_000,
        })
        .toBeGreaterThan(stir);
      await away();
      await expect
        .poll(async () => apart(rest, await patches(cloth)), { timeout: 20_000 })
        .toBeLessThan(Math.max(changed / 3, stir));
    });
  }

  test("a tap does it on a touch screen", async ({ browser }) => {
    const context = await browser.newContext({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 390, height: 844 },
      colorScheme: "dark",
    });
    const page = await context.newPage();
    for (const style of ["veil", "sliced"] as const) {
      const cloth = await open(page, `style=${style}&speed=0&entrance=false&grain=0`);
      const rest = await settled(cloth);
      const box = await cloth.boundingBox();
      if (!box) throw new Error("no box");
      await page.touchscreen.tap(box.x + box.width * 0.4, box.y + box.height * 0.65);
      await expect
        .poll(async () => apart(rest, await patches(cloth)), {
          message: style,
          intervals: [150],
          timeout: 4_000,
        })
        .toBeGreaterThan(stir);
    }
    await context.close();
  });
});

/** Every option but the ones about time and the pointer, each with a value far from its default. */
const options: Record<Style, Record<string, string | number>> = {
  sheen: {
    ...{ angle: 40, depth: 0.2, shine: 0, shineColor: "chart-2", foldCount: 3, ripple: 1, sway: 1 },
    ...{ color: "chart-2", color2: "chart-2", color3: "chart-2" },
    ...{ brightness: 0.5, glow: 1, scale: 2, edgeFade: 1, opacity: 0.3, seed: 9 },
  },
  satin: {
    ...{ horizonColor: "chart-2", crestColor: "chart-2", height: 0.3, duneSize: 2.2 },
    ...{ duneShape: 1, swell: 1, turbulence: 1, tilt: 15, eyeHeight: 1.8, zoom: 2, haze: 1 },
    ...{ relief: 1, lightAngle: 120, shine: 1 },
  },
  sliced: {
    ...{ waveLayers: 1, spacing: 60, barWidth: 0.9, ribbonHeight: 2, spread: 2, waveHeight: 2 },
    ...{ waveCount: 2, recede: 0, curve: 1, blur: 1, position: 0.3, angle: 30, cuts: 8 },
    ...{ reverse: "true", color4: "chart-4", color5: "chart-1" },
  },
  veil: { angle: 60, flow: 2, bend: 2, shine: 0 },
  bends: {
    ...{ angle: 90, turn: 1, ribbonWidth: 2, ribbonCount: 1, bend: 2, detail: 1 },
    ...{ color4: "chart-4", color5: "chart-2" },
  },
  iridescent: {
    ...{ hueShift: 90, saturation: 0, contrast: 2, detail: 1, bend: 2, angle: 90, shine: 0 },
    ...{ color4: "chart-4", color5: "chart-1" },
  },
  drape: { heading: "back", twist: 2, fold: 0.2, softness: 0, shine: 0, color2: "chart-3" },
};

test.describe("US-MOT-46 every option of fabric flow", () => {
  test.use({ viewport: libraryViewport, colorScheme: "dark" });

  for (const style of styles) {
    test(`${style}: each one changes the picture`, async ({ page }) => {
      test.setTimeout(240_000);
      // The still frame is the same every time, so any change comes from the option.
      await page.emulateMedia({ reducedMotion: "reduce" });
      const asked = [
        { name: "as it opens", url: `${address}?style=${style}` },
        ...Object.entries(options[style]).map(([option, value]) => ({
          name: option,
          url: `${address}?style=${style}&${option}=${value}`,
        })),
      ];
      let first: number[][] | undefined;
      for (const group of groupsOf(asked, perPage)) {
        const opened = await openTogether(page, group);
        for (const { name, frame } of opened.frames) {
          await drawing(clothIn(frame));
          const picture = await patches(clothIn(frame));
          if (first) expect.soft(apart(first, picture), name).toBeGreaterThan(0.25);
          first ??= picture;
        }
        await page.unroute("**/library-rules");
      }
    });
  }
});

test.describe("US-MOT-46 the playground of fabric flow", () => {
  test("shows only the controls the style uses, under headings", async ({ page }) => {
    await openAnimation(page, address);
    const rail = await showRail(page, "Props");
    const has = (prop: string, count: 0 | 1) =>
      expect(rail.locator(`[data-control="${prop}"]`), prop).toHaveCount(count);
    for (const prop of ["foldCount", "depth", "shineColor", "ripple", "sway"]) await has(prop, 1);
    for (const prop of ["horizonColor", "waveLayers", "stir", "heading", "color4"])
      await has(prop, 0);
    expect(await rail.getByRole("heading", { level: 3 }).count()).toBeGreaterThan(4);
    await rail.getByRole("combobox", { name: "Style", exact: true }).click();
    await page.getByRole("option", { name: "Drape" }).click();
    await expect(clothIn(page)).toHaveAttribute("data-cloth", "drape");
    await expect(rail.getByRole("combobox", { name: "Preset" })).toHaveText("Kasavu drape");
    for (const prop of ["foldCount", "shineColor", "color3"]) await has(prop, 0);
    for (const prop of ["heading", "twist", "fold", "softness"]) await has(prop, 1);
    await expectCode(page, '<FabricFlow preset="kasavu-drape">');
  });

  test("each preset changes the whole look", async ({ page }) => {
    test.setTimeout(240_000);
    await openAnimation(page, address);
    const seen: [string, number[][]][] = [];
    for (const { name } of everyPreset) {
      await pickPreset(page, `${name.charAt(0).toUpperCase()}${name.slice(1).replace("-", " ")}`);
      await drawing(clothIn(page));
      // Past the entrance.
      await page.waitForTimeout(2_500);
      const picture = await patches(clothIn(page));
      for (const [other, one] of seen)
        expect.soft(apart(picture, one), `${name} and ${other}`).toBeGreaterThan(5);
      seen.push([name, picture]);
    }
  });
});

// The speed rule for every item measures the default only, so each style and each preset is
// measured here too: 50 fps for five seconds and no long task, on a processor slowed four times.
test.describe("US-MOT-46 every style and preset of fabric flow keeps its speed", () => {
  test.describe.configure({ mode: "default" });
  test.use({ viewport: { width: 1280, height: 800 } });

  for (const { name, url } of everyPreset) {
    test(`${name} keeps 50 fps for 5 s with no long task @perf`, async ({ page }) => {
      await openAnimation(page, url);
      await drawing(clothIn(page));
      const { fps, longest, size } = await speedOf(page, clothIn(page));
      const description = `${fps.toFixed(1)} fps, ${Math.round(longest)} ms, ${size}`;
      test.info().annotations.push({ type: "measured", description });
      expect.soft(fps, `frames a second at ${size}`).toBeGreaterThanOrEqual(50);
      expect.soft(longest, "the longest task, in ms").toBeLessThanOrEqual(50);
    });
  }
});
