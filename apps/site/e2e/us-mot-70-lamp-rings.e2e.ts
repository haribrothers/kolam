import { expect, type Locator, test } from "@playwright/test";
import { controls } from "../../../packages/ui/src/lamp-rings/controls";
import { controlsByStyle } from "../../../packages/ui/src/lamp-rings/looks";
import { lampRingsHomes, lampRingsPresets } from "../../../packages/ui/src/lamp-rings/presets";
import { apart, everyFrame, lightness, patches, settled } from "./support/patches";
import { openAlone, testShaderStyles } from "./support/shader-styles";

testShaderStyles({
  story: "US-MOT-70",
  item: "lamp-rings",
  component: "LampRings",
  mark: "data-motion",
  prop: "motion",
  homes: lampRingsHomes,
  presets: lampRingsPresets,
  controls,
  controlsByStyle,
  // How they answer the pointer. The tests below look at these.
  unseen: ["grain", "swell", "pointerLight", "parallax"],
  touch: "followPointer=true",
  sparse: true,
});

const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
const moving = "entrance=false&quietZone=off&grain=0";
const still = `${moving}&speed=0`;

/** The light over the ground at a distance from the middle, as a share of the height, and an angle. */
async function round(field: Locator, high = 240) {
  const box = await field.boundingBox();
  if (!box) throw new Error("no box");
  const wide = Math.round((box.width / box.height) * high);
  const light = lightness(await patches(field, wide, high));
  const ground = Math.min(...light);
  const at = (far: number, degrees: number) => {
    const angle = (degrees * Math.PI) / 180;
    const x = Math.round(wide / 2 - 0.5 + Math.cos(angle) * far * high);
    const y = Math.round(high / 2 - 0.5 - Math.sin(angle) * far * high);
    return (light[y * wide + x] ?? ground) - ground;
  };
  /** The brightest light within a little of that distance. */
  const near = (far: number, degrees: number) =>
    Math.max(...[-3, -2, -1, 0, 1, 2, 3].map((step) => at(far + step / high, degrees)));
  /** Where the light is brightest, from the middle out, at an angle. */
  const peak = (degrees: number, from: number, to: number) => {
    const list = Array.from({ length: Math.round((to - from) * high) }, (_, i) => {
      const far = from + i / high;
      return { far, value: at(far, degrees) };
    });
    return list.reduce((best, one) => (one.value > best.value ? one : best));
  };
  return { box, light, ground, at, near, peak, reach: box.width / box.height / 2 };
}

/** Where three rings are with a radius of 0.1 and a spacing of 0.3, as shares of the height. */
const places = [0.175, 0.26, 0.345];

/**
 * Every frame for `ms`: the light on the line through the middle, at a distance to its right. The
 * computer may be too busy for screenshots to follow the rings.
 */
async function beside(field: Locator, ms: number) {
  const box = await field.boundingBox();
  if (!box) throw new Error("no box");
  const [wide, high] = [400, 24];
  const frames = await everyFrame(field, ms, wide, high);
  return frames.map(({ light }) => (far: number) => {
    const x = Math.round(wide / 2 - 0.5 + ((far * box.height) / box.width) * wide);
    const at = (dx: number) => light[(high / 2) * wide + x + dx] ?? 0;
    return Math.max(at(-1), at(0), at(1));
  });
}

test.describe("US-MOT-70 lamp-rings: what it shows", () => {
  test.use({ colorScheme: "dark" });

  test("the smallest is a third of the box high, bright at its sides and gone at the top and foot", async ({
    page,
  }) => {
    // Breathing, every ring is lit at once.
    const { near, peak } = await round(
      await openAlone(page, "lamp-rings", `motion=breathe&${still}&expansion=0`),
    );
    for (const side of [0, 180]) {
      const first = peak(side, 0.1, 0.42);
      expect(first.value).toBeGreaterThan(45);
      expect(first.far).toBeGreaterThan(0.27);
      expect(first.far).toBeLessThan(0.39);
    }
    const { far } = peak(0, 0.1, 0.42);
    for (const end of [90, 270]) expect(near(far, end)).toBeLessThan(near(far, 0) * 0.35);
    // The middle is empty.
    for (const degrees of [0, 45, 90, 180, 270]) expect(near(0.08, degrees)).toBeLessThan(10);
  });

  test("pulse: they light one after another, from the inside out", async ({ page }) => {
    const query = `${moving}&count=3&radius=0.1&spacing=0.3&expansion=0`;
    const looks = await beside(await openAlone(page, "lamp-rings", query), 7_000);
    /** Which ring is the brightest, frame after frame, once it clearly is. */
    const order: number[] = [];
    for (const light of looks) {
      const lit = places.map((far) => light(far));
      const [first = 0, second = 0] = [...lit].sort((a, b) => b - a);
      const most = lit.indexOf(first);
      if (first > second * 1.3 && order.at(-1) !== most) order.push(most);
    }
    expect(order.length).toBeGreaterThanOrEqual(4);
    for (const [i, ring] of order.slice(1).entries()) expect(ring).toBe(((order[i] ?? 0) + 1) % 3);
  });

  test("ripple: rings flow outward without end", async ({ page }) => {
    const query = `motion=ripple&${moving}&count=3&spacing=1&radius=0.1`;
    const looks = await beside(await openAlone(page, "lamp-rings", query), 6_000);
    /** Where the light is brightest between two distances. */
    const peak = (light: (far: number) => number, from: number, to: number) =>
      Array.from({ length: Math.round((to - from) * 200) }, (_, i) => from + i / 200).reduce(
        (best, far) => (light(far) > light(best) ? far : best),
        from,
      );
    // Each ring that comes by is followed for a while: it never turns back.
    let [far, steps, lost] = [0, 0, 0];
    for (const light of looks) {
      if (far === 0 || far > 0.7 || light(far) < 0.01) {
        far = peak(light, 0.2, 0.6);
        continue;
      }
      const next = peak(light, far - 0.03, far + 0.05);
      if (next > far + 0.002) steps++;
      if (next < far - 0.011) lost++;
      far = next;
    }
    expect(steps).toBeGreaterThan(12);
    expect(lost).toBeLessThanOrEqual(steps / 6);
  });

  test("breathe: they all rise and fall gently together", async ({ page }) => {
    const query = `motion=breathe&${moving}&count=3&radius=0.1&spacing=0.3&expansion=0`;
    const looks = await beside(await openAlone(page, "lamp-rings", query), 6_000);
    const above = places.map((far) => {
      const light = looks.map((look) => look(far));
      const middle = mean(light);
      expect(Math.max(...light)).toBeGreaterThan(Math.min(...light) * 1.3);
      // Never out.
      expect(Math.min(...light)).toBeGreaterThan(0.005);
      return light.map((value) => value > middle);
    });
    // Each is bright at the same time as the next, but for a little: the breath starts in the middle.
    for (const i of [0, 1]) {
      const together = (above[i] ?? []).filter((one, at) => one === above[i + 1]?.[at]).length;
      expect(together / looks.length, `rings ${i + 1} and ${i + 2}`).toBeGreaterThan(0.65);
    }
  });

  test("rings near the pointer thicken and brighten, and the far side doesn't", async ({
    page,
  }) => {
    const query = `motion=breathe&${still}&followPointer=true&parallax=0&swell=1&pointerLight=1`;
    const field = await openAlone(page, "lamp-rings", query);
    await settled(field);
    const before = await patches(field, 96, 48);
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    await page.mouse.move(box.x + box.width / 2 + box.height * 0.33, box.y + box.height / 2);
    await settled(field);
    const more = lightness(await patches(field, 96, 48)).map(
      (value, i) => value - (lightness(before)[i] ?? 0),
    );
    const half = (right: boolean) => mean(more.filter((_, i) => i % 96 >= 48 === right));
    expect(half(true)).toBeGreaterThan(0.5);
    expect(Math.abs(half(false))).toBeLessThan(half(true) / 5);
  });

  test("a click sends one complete ring outward", async ({ page }) => {
    // The ring crosses the box in a third of a second, so time is stepped by hand: however slow
    // the computer, each frame comes a sixtieth of a second after the one before.
    await page.clock.install();
    const field = await openAlone(page, "lamp-rings", still);
    await settled(field);
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    // At the top and the foot, where the rings at rest show nothing.
    const [across, down] = [120, 60];
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 500);
    let done = false;
    const watched = everyFrame(field, 2_500, across, down).finally(() => {
      done = true;
    });
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    while (!done) await page.clock.runFor(100);
    const frames = await watched;
    const places: number[] = [];
    let least = 1;
    for (const { light } of frames) {
      const row = (y: number) => light[y * across + across / 2] ?? 0;
      const up = Array.from({ length: down / 2 - 2 }, (_, i) => row(down / 2 - 3 - i));
      const low = Array.from({ length: down / 2 - 2 }, (_, i) => row(down / 2 + 2 + i));
      const top = Math.max(...up);
      const far = up.indexOf(top);
      least = Math.min(least, top);
      if (top < 0.02) continue;
      places.push(far);
      // The foot is lit as far out as the top.
      expect(Math.abs(low.indexOf(Math.max(...low)) - far)).toBeLessThanOrEqual(2);
    }
    expect(places.length).toBeGreaterThan(1);
    expect(places).toEqual([...places].sort((a, b) => a - b));
    expect((places.at(-1) ?? 0) - (places[0] ?? 0)).toBeGreaterThan(5);
    expect(least).toBeLessThan(0.01);
  });

  test("grain roughens its light", async ({ page }) => {
    const pictures: number[][][] = [];
    for (const grain of [0, 1]) {
      const query = `entrance=false&speed=0&quietZone=off&grain=${grain}`;
      pictures.push(await patches(await openAlone(page, "lamp-rings", query), 384, 192));
    }
    expect(apart(pictures[0] ?? [], pictures[1] ?? [])).toBeGreaterThan(0.3);
  });

  test("is rich ink on a light page, in its own colours", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    const own = `${still}&motion=breathe&color1=%2300aa33&color2=%2300aa33&color3=%2300aa33`;
    const picture = await patches(await openAlone(page, "lamp-rings", own), 192, 96);
    const green = picture.filter(([r = 0, g = 0, b = 0]) => g > r + 25 && g > b + 25);
    expect(green.length / picture.length).toBeGreaterThan(0.08);
    expect(Math.min(...lightness(picture))).toBeLessThan(195);
  });
});
