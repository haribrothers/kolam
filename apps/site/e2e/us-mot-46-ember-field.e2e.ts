import { expect, test } from "@playwright/test";
import { controls } from "../../../packages/ui/src/ember-field/controls";
import { controlsByStyle, screenControls } from "../../../packages/ui/src/ember-field/looks";
import { emberFieldHomes, emberFieldPresets } from "../../../packages/ui/src/ember-field/presets";
import { passes } from "./support/page-clock";
import { apart, lightness, patches, settled } from "./support/patches";
import { openAlone, testShaderStyles } from "./support/shader-styles";

testShaderStyles({
  item: "ember-field",
  component: "EmberField",
  mark: "data-ember",
  homes: emberFieldHomes,
  presets: emberFieldPresets,
  controls,
  controlsByStyle,
  onlyWith: { prop: "finish", value: "crt", controls: screenControls },
  lasting: ["screen"],
});

const [across, down] = [24, 12];
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const still = "entrance=false&speed=0&quietZone=off";
const share = (light: number[], is: (value: number) => boolean) =>
  light.filter(is).length / light.length;

test.describe("US-MOT-46 ember-field: what each style shows", () => {
  test.use({ colorScheme: "dark" });

  test("wave: two broad ribbons of different colours through the middle half, and dark round them", async ({
    page,
  }) => {
    const picture = await patches(await openAlone(page, "ember-field", still));
    const light = lightness(picture);
    const rows = Array.from({ length: down }, (_, row) =>
      mean(light.slice(row * across, (row + 1) * across)),
    );
    const middle = mean(rows.slice(4, 8));
    expect(mean([...rows.slice(0, 2), ...rows.slice(-2)])).toBeLessThan(middle / 2.5);
    expect(share(light, (value) => value < 25)).toBeGreaterThan(0.5);
    const hues = [
      picture.some(([r = 0, g = 0, b = 0]) => b > r + 25 || g > r + 25),
      picture.some(([r = 0, g = 0, b = 0]) => r > g + 25 && r > b + 5),
    ];
    expect(hues).toEqual([true, true]);
    // They run the full width, and are bands rather than lines: in most columns two rows are lit.
    const lit = Array.from(
      { length: across },
      (_, x) => light.filter((value, i) => i % across === x && value > 45).length,
    );
    expect(Math.min(...lit)).toBeGreaterThanOrEqual(1);
    expect(share(lit, (rows) => rows >= 2)).toBeGreaterThan(0.6);
  });

  test("wave: both colours stay under the pointer and after a click", async ({ page }) => {
    const field = await openAlone(page, "ember-field", "entrance=false&speed=0&quietZone=off");
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    const white = (picture: number[][]) =>
      picture.filter((rgb) => Math.min(...rgb) > 200).length / picture.length;
    const coloured = (picture: number[][]) =>
      picture.filter((rgb) => Math.max(...rgb) - Math.min(...rgb) > 60).length / picture.length;
    const before = await settled(field);
    await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.45);
    await page.mouse.click(box.x + box.width * 0.4, box.y + box.height * 0.45);
    await passes(page, 300);
    const after = await patches(field);
    expect(coloured(after)).toBeGreaterThan(coloured(before) * 0.85);
    expect(white(after)).toBeLessThan(white(before) + 0.05);
  });

  test("swirl: paint from edge to edge, one colour outside and the other in the middle", async ({
    page,
  }) => {
    const query = `style=swirl&${still}&finish=none&turn=0&color=%23ff2000&color2=%230050ff&color3=%23000000`;
    const picture = await patches(await openAlone(page, "ember-field", query));
    const lean = (inside: boolean) =>
      mean(
        picture.flatMap(([r = 0, , b = 0], i) => {
          const x = (((i % across) + 0.5) / across - 0.5) * 2;
          const y = ((Math.floor(i / across) + 0.5) / down - 0.5) * 2;
          return Math.hypot(x * 1.8, y) < 0.6 === inside ? [r - b] : [];
        }),
      );
    expect(lean(false)).toBeGreaterThan(lean(true) + 20);
    // The third colour has about a quarter of the box. Without a lamp or a glow the red and blue of
    // each paint add up to 255 and black has none, so what is missing is its share.
    const flat = await patches(
      await openAlone(page, "ember-field", `${query}&lighting=0&glow=0&grain=0`),
    );
    const dark = 1 - mean(flat.map(([r = 0, , b = 0]) => (r + b) / 255));
    expect(dark).toBeGreaterThan(0.17);
    expect(dark).toBeLessThan(0.36);
  });

  test("screen: a third bright, a quarter dim and the rest dark, in one colour, on glass with rounded corners", async ({
    page,
  }) => {
    const picture = await patches(
      await openAlone(page, "ember-field", `style=screen&${still}&vignette=0&color=%2300ccaa`),
    );
    const light = lightness(picture);
    // Every tone is one of that colour's.
    expect(picture.filter(([r = 0, g = 0]) => r > g + 12)).toEqual([]);
    const atCorners = async (round: string) => {
      const query = `style=screen&${still}&vignette=0&glow=0&${round}`;
      const seen = lightness(await patches(await openAlone(page, "ember-field", query)));
      return [0, across - 1, across * (down - 1), across * down - 1].map((i) => seen[i] ?? 0);
    };
    const rounded = await atCorners("corners=1");
    const square = await atCorners("corners=0&roundScreen=0");
    // Outside the glass there is only the page.
    for (const value of rounded) expect(value).toBeLessThan(25);
    expect(mean(square)).toBeGreaterThan(mean(rounded) + 10);
    // Some of it is bright, some dim and some off.
    const bright = Math.max(...light);
    expect(bright).toBeGreaterThan(80);
    const shares = [
      share(light, (value) => value < bright * 0.25),
      share(light, (value) => value >= bright * 0.25 && value < bright * 0.65),
      share(light, (value) => value >= bright * 0.65),
    ];
    for (const [i, [least = 0, most = 1] = []] of [
      [0.25, 0.6],
      [0.12, 0.45],
      [0.18, 0.45],
    ].entries()) {
      expect(shares[i]).toBeGreaterThan(least);
      expect(shares[i]).toBeLessThan(most);
    }
  });

  test("screen: a click brings another channel, and the screen gets no brighter", async ({
    page,
  }) => {
    const query = `style=screen&${still}&followPointer=false&grain=0`;
    const field = await openAlone(page, "ember-field", query);
    const before = await settled(field);
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    await page.mouse.click(box.x + box.width / 2, box.y + 30);
    const during: number[] = [];
    const start = Date.now();
    while (Date.now() - start < 1_300) during.push(mean(lightness(await patches(field))));
    const after = await settled(field);
    expect(apart(before, after)).toBeGreaterThan(8);
    const usual = Math.max(mean(lightness(before)), mean(lightness(after)));
    expect(Math.max(...during)).toBeLessThan(usual * 1.1);
  });

  test("currents: pools of glow with the ground between them", async ({ page }) => {
    const light = lightness(
      await patches(await openAlone(page, "ember-field", `style=currents&${still}`)),
    );
    expect(share(light, (value) => value < 28)).toBeGreaterThan(0.15);
    expect(share(light, (value) => value > 70)).toBeGreaterThan(0.1);
  });

  test("the old screen goes over any style, with lines that stay where they are", async ({
    page,
  }) => {
    for (const style of ["wave", "swirl", "currents"]) {
      const query = `style=${style}&${still}`;
      const plain = await patches(await openAlone(page, "ember-field", `${query}&finish=none`));
      const field = await openAlone(page, "ember-field", `${query}&finish=crt&followPointer=false`);
      const first = await settled(field);
      expect(apart(plain, first), style).toBeGreaterThan(1.5);
      await passes(page, 1_000);
      expect(apart(first, await patches(field)), style).toBeLessThan(0.3);
    }
  });

  test("an afterglow keeps what was lit a moment ago", async ({ page }) => {
    const lit = async (afterglow: number) => {
      const query = `finish=crt&speed=3&quietZone=off&entrance=false&grain=0&afterglow=${afterglow}`;
      const field = await openAlone(page, "ember-field", query);
      const seen: number[] = [];
      for (let i = 0; i < 12; i++) {
        seen.push(mean(lightness(await patches(field))));
        await passes(page, 250);
      }
      return mean(seen);
    };
    expect(await lit(1)).toBeGreaterThan((await lit(0)) * 1.04);
  });
});
