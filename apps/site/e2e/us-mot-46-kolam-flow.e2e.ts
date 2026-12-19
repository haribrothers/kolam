import { expect, test } from "@playwright/test";
import { controls } from "../../../packages/ui/src/kolam-flow/controls";
import { controlsByStyle } from "../../../packages/ui/src/kolam-flow/looks";
import { kolamFlowHomes, kolamFlowPresets } from "../../../packages/ui/src/kolam-flow/presets";
import { apart, lightness, patches } from "./support/patches";
import { openAlone, testShaderStyles } from "./support/shader-styles";

testShaderStyles({
  item: "kolam-flow",
  component: "KolamFlow",
  mark: "data-flow",
  homes: kolamFlowHomes,
  presets: kolamFlowPresets,
  controls,
  controlsByStyle,
});

const [across, down] = [24, 12];
/** The lightness of the patches in a part of the picture, its sides given as shares of it. */
const part = (light: number[], left: number, top: number, right: number, bottom: number) =>
  light.filter((_, i) => {
    const [x, y] = [((i % across) + 0.5) / across, (Math.floor(i / across) + 0.5) / down];
    return x >= left && x < right && y >= top && y < bottom;
  });
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const still = "entrance=false&speed=0&quietZone=off";

test.describe("US-MOT-46 kolam-flow: what each style shows", () => {
  test.use({ colorScheme: "dark" });

  /** How much brighter the brightest patch of a sheet is than the middle one. */
  const crease = (light: number[]) => {
    const sheet = light.filter((value) => value > 30).sort((a, b) => a - b);
    return (sheet.at(-1) ?? 0) / (sheet[Math.floor(sheet.length / 2)] ?? 1);
  };

  test("lines: a sheet from the lower left with bright creases, over an empty ground", async ({
    page,
  }) => {
    const light = lightness(await patches(await openAlone(page, "kolam-flow", still)));
    // The corners beside the sheet are bare.
    expect(mean(part(light, 0, 0, 0.3, 0.4))).toBeLessThan(22);
    expect(light.filter((value) => value < 25).length / light.length).toBeGreaterThan(0.35);
    // Where the threads crowd together it is far brighter than the sheet around.
    expect(crease(light)).toBeGreaterThan(1.6);
    const flat = await patches(await openAlone(page, "kolam-flow", `${still}&folds=0`));
    expect(crease(lightness(flat))).toBeLessThan(1.6);
  });

  test("lines: the pointer steers the waves, or parts the threads", async ({ page }) => {
    const seen: number[][][] = [];
    for (const pointerEffect of ["steer", "part"]) {
      const field = await openAlone(page, "kolam-flow", `${still}&pointerEffect=${pointerEffect}`);
      await field.hover({ position: { x: 420, y: 260 } });
      await page.waitForTimeout(1_500);
      seen.push(await patches(field));
    }
    expect(apart(seen[0] ?? [], seen[1] ?? [])).toBeGreaterThan(1);
  });

  test("pinched: threads wide apart at both sides cross at one white-hot point", async ({
    page,
  }) => {
    const picture = await patches(await openAlone(page, "kolam-flow", `style=pinched&${still}`));
    const light = lightness(picture);
    const brightest = light.indexOf(Math.max(...light));
    expect(Math.abs((brightest % across) - across / 2 + 0.5)).toBeLessThanOrEqual(1);
    expect(Math.abs(Math.floor(brightest / across) - down / 2 + 0.5)).toBeLessThanOrEqual(1);
    const [r = 0, g = 0, b = 0] = picture[brightest] ?? [];
    expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(60);
    // Beside the crossing only its own row is lit; near the sides most rows are.
    const rows = (left: number, right: number) =>
      Array.from({ length: down }, (_, row) =>
        Math.max(...part(light, left, row / down, right, (row + 1) / down)),
      ).filter((value) => value > 26).length;
    expect(rows(0.1, 0.2)).toBeGreaterThan(rows(0.46, 0.54));
    expect(light.filter((value) => value < 26).length / light.length).toBeGreaterThan(0.4);
  });

  test("fibres: three ribbons in three colours at three heights", async ({ page }) => {
    const picture = await patches(
      await openAlone(page, "kolam-flow", `style=fibres&${still}&dust=0&angle=0`),
    );
    const rows = (is: (r: number, g: number, b: number) => boolean) =>
      picture.flatMap(([r = 0, g = 0, b = 0], i) =>
        Math.max(r, g, b) > 30 && is(r, g, b) ? [Math.floor(i / across)] : [],
      );
    const teal = rows((r, g) => g > r + 8);
    const orange = rows((r, g, b) => r > g + 12 && r > b + 12);
    expect(teal.length).toBeGreaterThan(10);
    expect(orange.length).toBeGreaterThan(10);
    expect(mean(teal)).toBeLessThan(mean(orange));
  });

  test("flux: separate strokes over a ground that is mostly empty", async ({ page }) => {
    const light = lightness(
      await patches(await openAlone(page, "kolam-flow", `style=flux&${still}`)),
    );
    expect(light.filter((value) => value < 28).length / light.length).toBeGreaterThan(0.35);
    expect(Math.max(...light)).toBeGreaterThan(90);
    // Every quarter of the box has strokes.
    for (const [x, y] of [
      [0, 0],
      [0.5, 0],
      [0, 0.5],
      [0.5, 0.5],
    ] as const)
      expect(Math.max(...part(light, x, y, x + 0.5, y + 0.5))).toBeGreaterThan(40);
  });

  test("twists: thick, solid cords with the ground between them", async ({ page }) => {
    const light = lightness(
      await patches(await openAlone(page, "kolam-flow", `style=twists&${still}`)),
    );
    expect(light.filter((value) => value > 60).length / light.length).toBeGreaterThan(0.25);
    expect(light.filter((value) => value < 30).length / light.length).toBeGreaterThan(0.12);
  });

  test("draws in the theme's colours, and again when the mode or a colour changes", async ({
    page,
  }) => {
    const green = (picture: number[][]) =>
      picture.filter(([r = 0, g = 0, b = 0]) => g > r + 12 && g > b + 12).length;
    const query = `style=twists&${still}`;
    const dark = await patches(await openAlone(page, "kolam-flow", query));
    expect(green(dark)).toBe(0);
    const lime = "&color=%2300ff44&color2=%2300ff44&color3=%2300ff44";
    const own = await patches(await openAlone(page, "kolam-flow", query + lime));
    expect(green(own)).toBeGreaterThan(40);
    await page.emulateMedia({ colorScheme: "light" });
    expect(mean(lightness(await patches(page.locator("[data-slot=kolam-flow]"))))).toBeGreaterThan(
      mean(lightness(own)) + 60,
    );
  });
});
