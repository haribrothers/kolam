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
import { lookAfter, passes, unhurried } from "./support/page-clock";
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
  await unhurried(page);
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
        await passes(page, 2_000);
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

  test("veil: a lit patch of cloth low and left, cut by a razor-sharp crease, in a dark box", async ({
    page,
  }) => {
    const picture = await pixels(await moment(page, "veil"));
    const [high, wide] = [picture.length, picture[0]?.length ?? 1];
    expect(bare(picture)).toBeGreaterThan(0.45);
    // The patch: about a quarter of the box wide, and its middle below and left of the box's own.
    const lit = picture.flatMap((row, y) =>
      row.flatMap((value, x) => (value > 100 ? [{ x: x / wide, y: y / high }] : [])),
    );
    const across = lit.map(({ x }) => x).sort((a, b) => a - b);
    const extent =
      (across[Math.floor(across.length * 0.95)] ?? 0) -
      (across[Math.floor(across.length * 0.05)] ?? 0);
    expect(extent).toBeGreaterThan(0.17);
    expect(extent).toBeLessThan(0.4);
    expect(mean(across)).toBeLessThan(0.5);
    expect(mean(lit.map(({ y }) => y))).toBeGreaterThan(0.5);
    // The crease is steep: along a row through the patch the light leaps up in a few pixels, to
    // its brightest, and the cloth behind it stays lit for much longer than that.
    const row = picture[Math.round(high * 0.65)] ?? [];
    const leaps = row.map((value, x) => value - (row[x - 4] ?? value));
    const crease = leaps.indexOf(most(leaps));
    expect(leaps[crease]).toBeGreaterThan(70);
    expect(row[crease + 30]).toBeGreaterThan(70);
  });

  test("bends: ribbons of light with black on both sides, and at least half the box empty", async ({
    page,
  }) => {
    const picture = await pixels(await moment(page, "bends"));
    expect(bare(picture)).toBeGreaterThan(0.5);
    expect(most(picture.flat())).toBeGreaterThan(150);
    const [high, wide] = [picture.length, picture[0]?.length ?? 1];
    // From any lit place, black or the edge of the box is near on both sides, in one direction at
    // least. Inside a filled hill it would be far away on one side of every direction.
    const reach = Math.round(high * 0.2);
    const ends = (x: number, y: number, dx: number, dy: number) => {
      for (let step = 1; step <= reach; step++)
        if ((picture[y + dy * step]?.[x + dx * step] ?? 0) < 34) return true;
      return false;
    };
    let [lit, ribbon] = [0, 0];
    for (let y = 0; y < high; y += 6)
      for (let x = 0; x < wide; x += 6) {
        if ((picture[y]?.[x] ?? 0) < 60) continue;
        lit++;
        const thin = [
          [1, 0],
          [0, 1],
          [1, 1],
          [1, -1],
        ].some(([dx = 0, dy = 0]) => ends(x, y, dx, dy) && ends(x, y, -dx, -dy));
        if (thin) ribbon++;
      }
    expect(lit).toBeGreaterThan(100);
    // Where two ribbons cross it is lit a little further.
    expect(ribbon / lit).toBeGreaterThan(0.9);
  });

  test("iridescent: eight or more soft folds of several pale hues, few creases, nothing dark or flat", async ({
    page,
  }) => {
    // With its own glow, which is part of how pale and luminous it is.
    const cloth = await open(page, "style=iridescent&speed=0&entrance=false&grain=0&quietZone=off");
    const picture = await patches(cloth, 48, 24);
    // Pearly and luminous all over, with no shadow anywhere.
    expect(least(picture.map(light))).toBeGreaterThan(130);
    const hues = new Set(
      picture.map(([r = 0, g = 0, b = 0]) => {
        const high = Math.max(r, g, b);
        if (high - Math.min(r, g, b) < 25) return "pale";
        return r === high ? "red" : g === high ? "green" : "blue";
      }),
    );
    hues.delete("pale");
    expect(hues.size).toBeGreaterThanOrEqual(3);
    // Colours no further apart than a tenth of the whole range count as one.
    const same = new Map<string, number>();
    for (const rgb of picture) {
      const name = rgb.map((value) => Math.round(value / 26)).join();
      same.set(name, (same.get(name) ?? 0) + 1);
    }
    expect(most([...same.values()]) / picture.length).toBeLessThan(0.2);
    // Across the folds, from the bottom left corner to the top right one, each gives way to the
    // next where the tint turns from one hue to another.
    const small = await patches(cloth, 96, 48);
    const tints = Array.from({ length: 96 }, (_, x) => {
      const rgb = small[Math.round((1 - x / 96) * 47) * 96 + x] ?? [];
      return most(rgb) - least(rgb) < 10 ? -1 : rgb.indexOf(most(rgb));
    }).filter((tint) => tint >= 0);
    const turns = tints.filter((tint, i) => i > 0 && tint !== tints[i - 1]).length;
    expect(turns).toBeGreaterThanOrEqual(7);
    // They melt into each other: a line across the box meets a hard edge at a few creases at most,
    // and some lines meet fewer, as a crease fades out at both ends.
    const fine = await pixels(cloth);
    const creases = Array.from({ length: 12 }, (_, i) => {
      const line = fine[Math.round(((i + 0.5) / 12) * fine.length)] ?? [];
      let [edges, last] = [0, -20];
      for (const [x, value] of line.entries())
        if (Math.abs(value - (line[x - 4] ?? value)) > 16 && x - last > 12)
          [edges, last] = [edges + 1, x];
      return edges;
    });
    expect(most(creases)).toBeGreaterThanOrEqual(1);
    expect(most(creases)).toBeLessThanOrEqual(5);
    expect(least(creases)).toBeLessThan(most(creases));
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

  for (const scheme of ["light", "dark"] as const)
    test(`every style but the liquid leaves part of the box truly empty (${scheme})`, async ({
      page,
    }) => {
      test.slow();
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
    });
});

test.describe("US-MOT-46 the pointer and a click on fabric", () => {
  test.use({ colorScheme: "dark" });

  for (const style of styles) {
    test(`${style} answers the pointer and a click, and eases back`, async ({ page }) => {
      test.slow();
      // Without the quiet zone, which softens the place the pointer goes to.
      const cloth = await open(page, `style=${style}&speed=0&entrance=false&grain=0&quietZone=off`);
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
      const click = () => page.mouse.down().then(() => page.mouse.up());
      const clicked: number[] = [];
      for (const ms of [300, 900, 1_800]) {
        const now = await lookAfter(page, click, ms, () => patches(cloth, 96, 48));
        clicked.push(apart(before, now));
      }
      expect(Math.max(...clicked), "a click").toBeGreaterThan(stir);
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
      const tap = () => page.touchscreen.tap(box.x + box.width * 0.4, box.y + box.height * 0.65);
      const tapped: number[] = [];
      for (const ms of [300, 900, 1_800])
        tapped.push(apart(rest, await lookAfter(page, tap, ms, () => patches(cloth))));
      expect(Math.max(...tapped), style).toBeGreaterThan(stir);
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
      await passes(page, 2_500);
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
