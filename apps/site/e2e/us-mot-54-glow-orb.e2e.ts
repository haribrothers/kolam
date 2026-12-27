import { expect, type Locator, type Page, test } from "@playwright/test";
import { controls } from "../../../packages/ui/src/glow-orb/controls";
import { controlsByStyle } from "../../../packages/ui/src/glow-orb/looks";
import { glowOrbHomes, glowOrbPresets } from "../../../packages/ui/src/glow-orb/presets";
import { passes } from "./support/page-clock";
import { apart, drawing, lightness, onStage, patches, settled } from "./support/patches";
import { openAlone, testShaderStyles } from "./support/shader-styles";

testShaderStyles({
  item: "glow-orb",
  component: "GlowOrb",
  mark: "data-orb",
  story: "US-MOT-54",
  sparse: true,
  homes: glowOrbHomes,
  presets: glowOrbPresets,
  controls,
  controlsByStyle,
  onlyWith: { prop: "state", value: "speaking", controls: ["level", "sensitivity"] },
  unseen: [
    ...["dustSpeed", "spin", "turnOnHover", "swell", "pointerLight", "parallax"],
    // Fine enough to vanish in patches; a test below looks at it in pixels.
    "grain",
  ],
});

const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
const most = (values: number[]) => values.reduce((a, b) => Math.max(a, b), 0);
const still = "entrance=false&speed=0&quietZone=off&grain=0";
const styles = Object.keys(glowOrbHomes);

/** A small piece of the picture: where it is in radii of the orb from its middle, y up. */
interface Piece {
  x: number;
  y: number;
  r: number;
  light: number;
  rgb: number[];
}

/** The picture in small pieces. `size` is the orb's size, a share of the box's shorter side. */
async function pieces(field: Locator, size = 0.8): Promise<Piece[]> {
  const box = await field.boundingBox();
  if (!box) throw new Error("no box");
  const [across, down] = [Math.round(box.width / 4), Math.round(box.height / 4)];
  const picture = await patches(field, across, down);
  const radius = (size * Math.min(box.width, box.height)) / 2;
  const light = lightness(picture);
  return picture.map((rgb, i) => {
    const x = ((((i % across) + 0.5) / across) * box.width - box.width / 2) / radius;
    const y = (box.height / 2 - ((Math.floor(i / across) + 0.5) / down) * box.height) / radius;
    return { x, y, r: Math.hypot(x, y), light: light[i] ?? 0, rgb };
  });
}
const lightOf = (all: Piece[], is: (piece: Piece) => boolean) =>
  mean(all.filter(is).map(({ light }) => light));

/** Moves the pointer to a place in radii of the orb from its middle, y up. */
async function pointTo(page: Page, field: Locator, x: number, y: number) {
  const box = await field.boundingBox();
  if (!box) throw new Error("no box");
  const radius = 0.4 * Math.min(box.width, box.height);
  const at = [box.x + box.width / 2 + x * radius, box.y + box.height / 2 - y * radius] as const;
  await page.mouse.move(at[0] - 20, at[1]);
  await page.mouse.move(...at, { steps: 6 });
}

test.describe("US-MOT-54 glow-orb: what each style shows", () => {
  test.use({ colorScheme: "dark" });

  test("soft: a pale wave of cloud between a lighter sky and a deep pool, in a nearly round drop", async ({
    page,
  }) => {
    const all = await pieces(await openAlone(page, "glow-orb", still));
    const inside = (from: number, to: number) =>
      lightOf(all, ({ x, y }) => Math.abs(x) < 0.55 && y > from && y < to);
    const [pool, sky] = [inside(-0.85, -0.5), inside(0.5, 0.8)];
    expect(sky).toBeGreaterThan(pool * 1.8);
    // The wave between them is the brightest, close to white.
    const bright = all.filter(({ light }) => light > 205);
    expect(bright.length).toBeGreaterThan(20);
    for (const { y } of bright) expect(Math.abs(y)).toBeLessThan(0.7);
    // Never a plain radial gradient: round a circle inside it, light and dark take turns.
    const round = all.filter(({ r }) => r > 0.55 && r < 0.65).map(({ light }) => light);
    expect(most(round) - Math.min(...round)).toBeGreaterThan(90);
    // Its outline is nearly a circle, and beyond it the box is empty.
    expect(lightOf(all, ({ r }) => r > 1.35)).toBeLessThan(26);
    expect(lightOf(all, ({ r }) => r < 0.8)).toBeGreaterThan(60);
  });

  test("halo: one thin ring with a black middle, and a hot arc that swings to the pointer", async ({
    page,
  }) => {
    const field = await openAlone(page, "glow-orb", `style=halo&${still}`);
    const all = await pieces(field);
    // Round the whole ring there is light, however far from the hot arc.
    for (let part = 0; part < 12; part++) {
      const here = all.filter(
        ({ x, y, r }) =>
          r > 0.85 && r < 1.1 && Math.floor((Math.atan2(y, x) / Math.PI + 1) * 5.999) === part,
      );
      expect(most(here.map(({ light }) => light)), `part ${part}`).toBeGreaterThan(60);
    }
    expect(lightOf(all, ({ r }) => r < 0.6)).toBeLessThan(24);
    expect(lightOf(all, ({ r }) => r > 1.3)).toBeLessThan(24);
    /** Which side of its middle the light of the ring is on: 1 is right and -1 is left. */
    const arc = async () => {
      const near = (await pieces(field)).filter(({ r, light }) => r > 0.85 && r < 1.2 && light > 1);
      const heat = near.map(({ light }) => light ** 4);
      const sum = heat.reduce((a, b) => a + b, 0);
      const [x, y] = [
        near.reduce((all, { x }, i) => all + x * (heat[i] ?? 0), 0) / sum,
        near.reduce((all, { y }, i) => all + y * (heat[i] ?? 0), 0) / sum,
      ];
      return x / Math.hypot(x, y);
    };
    await pointTo(page, field, 0.95, -0.1);
    await expect.poll(arc, { timeout: 15_000 }).toBeGreaterThan(0.8);
    await pointTo(page, field, -0.95, -0.1);
    await expect.poll(arc, { timeout: 15_000 }).toBeLessThan(-0.8);
  });

  test("glass: a white-hot rim, dust that thins upward, and a hollow where the pointer is", async ({
    page,
  }) => {
    const field = await openAlone(page, "glow-orb", `style=glass&${still}&state=idle`);
    const all = await pieces(field);
    const rim = all.filter(({ r }) => r > 0.78 && r < 0.9);
    expect(rim.filter(({ light }) => light > 150).length / rim.length).toBeGreaterThan(0.2);
    const dust = (from: number, to: number) =>
      lightOf(all, ({ r, y }) => r < 0.7 && y > from && y < to);
    expect(dust(-0.7, -0.35)).toBeGreaterThan(dust(0.1, 0.6) * 1.15);
    expect(dust(0.1, 0.6)).toBeLessThan(50);
    expect(lightOf(all, ({ r }) => r > 1.6)).toBeLessThan(26);
    // The pointer pushes the dust out of a round hollow. The mist behind it stays, so the specks
    // are counted by how uneven the place is.
    const speckled = (piece: Piece[], x: number, y: number, reach: number) => {
      // Each piece against the next, so the mist's own slow change doesn't count.
      const steps = piece.flatMap((one, i) =>
        Math.hypot(one.x - x, one.y - y) < reach
          ? [Math.abs(one.light - (piece[i + 1]?.light ?? one.light))]
          : [],
      );
      return mean(steps);
    };
    const before = speckled(all, -0.1, -0.4, 0.16);
    await pointTo(page, field, -0.1, -0.4);
    await expect
      .poll(async () => speckled(await pieces(field), -0.1, -0.4, 0.16), { timeout: 15_000 })
      .toBeLessThan(before * 0.6);
  });

  test("filaments: one ribbon across a clear ball, warm on one side and cool on the other", async ({
    page,
  }) => {
    const query = `style=filaments&state=listening&level=0.4&${still}`;
    const all = await pieces(await openAlone(page, "glow-orb", query));
    // Mostly black inside, above and below the ribbon.
    const inside = all.filter(({ r }) => r < 0.85);
    expect(inside.filter(({ light }) => light < 30).length / inside.length).toBeGreaterThan(0.5);
    // It runs through the middle, and is warm on one side and cool on the other.
    const lit = (is: (piece: Piece) => boolean) =>
      all.filter((one) => one.r < 0.8 && one.light > 45 && is(one));
    const warmth = (some: Piece[]) => mean(some.map(({ rgb: [r = 0, , b = 0] }) => r - b));
    const [left, right] = [lit(({ x }) => x < -0.15), lit(({ x }) => x > 0.15)];
    expect(Math.min(left.length, right.length)).toBeGreaterThan(15);
    expect(Math.abs(warmth(left) - warmth(right))).toBeGreaterThan(40);
    expect(Math.sign(mean(left.map(({ y }) => y)))).not.toBe(
      Math.sign(mean(right.map(({ y }) => y))),
    );
    // It is broad, about a third of the ball's height, and goes from wall to wall.
    const ribbon = lit(() => true);
    const heights = ribbon.map(({ y }) => y);
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(0.6);
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(1.4);
    expect(Math.min(...ribbon.map(({ x }) => x))).toBeLessThan(-0.7);
    expect(Math.max(...ribbon.map(({ x }) => x))).toBeGreaterThan(0.7);
    // The glass has a rim, brighter at its sides, which goes with the glass.
    const rim = (some: Piece[], is: (piece: Piece) => boolean) =>
      lightOf(some, (one) => one.r > 1 && one.r < 1.1 && is(one));
    const sides = rim(all, ({ x }) => Math.abs(x) > 0.8);
    expect(sides).toBeGreaterThan(rim(all, ({ x }) => Math.abs(x) < 0.3));
    const bare = await pieces(await openAlone(page, "glow-orb", `${query}&glass=false`));
    expect(rim(bare, ({ x, y }) => Math.abs(x) > 0.7 && Math.abs(y) > 0.2)).toBeLessThan(
      rim(all, ({ x, y }) => Math.abs(x) > 0.7 && Math.abs(y) > 0.2) - 3,
    );
  });

  test("rings: large, brightest at the sides and thin at the top and the foot, at least two at any moment", async ({
    page,
  }) => {
    const field = await openAlone(
      page,
      "glow-orb",
      "style=rings&entrance=false&quietZone=off&grain=0",
    );
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    // An odd number of strips, so that one lies along the middle. Each is some 30 px high.
    const strips = 21;
    for (let moment = 0; moment < 5; moment++) {
      const all = await pieces(field);
      const ground = lightOf(all, ({ r }) => r > 2.9);
      const part = (is: (piece: Piece) => boolean) =>
        lightOf(all, (one) => one.r > 0.75 && one.r < 1.25 && is(one)) - ground;
      const side = part(({ y }) => Math.abs(y) < 0.2);
      expect(side).toBeGreaterThan(3);
      // They thin out to a gap there, which only their glow reaches.
      expect(side).toBeGreaterThan(part(({ x }) => Math.abs(x) < 0.04) * 1.5);
      // The empty middle is the biggest thing in the picture: two thirds of the box's height.
      expect(lightOf(all, ({ r }) => r < 0.65)).toBeLessThan(30);
      // Along the line through the middle, each ring is one narrow peak.
      const wide = Math.round(box.width);
      const row = lightness(await patches(field, wide, strips)).slice(
        Math.floor(strips / 2) * wide + Math.round(wide / 2),
        (Math.floor(strips / 2) + 1) * wide,
      );
      const peaks = row.filter(
        (value, x) =>
          value > 55 &&
          value >= most(row.slice(Math.max(0, x - 5), x + 6)) &&
          value > (row[x - 1] ?? 0),
      );
      expect(peaks.length).toBeGreaterThanOrEqual(2);
      await passes(page, 700);
    }
  });

  test("grain is a fine one, over what is lit", async ({ page }) => {
    test.slow();
    for (const style of styles) {
      const rough = async (grain: number) => {
        const query = `style=${style}&entrance=false&speed=0&quietZone=off&grain=${grain}`;
        const field = await openAlone(page, "glow-orb", query);
        const box = await field.boundingBox();
        if (!box) throw new Error("no box");
        return patches(field, Math.round(box.width), Math.round(box.height));
      };
      expect.soft(apart(await rough(0), await rough(1)), style).toBeGreaterThan(0.25);
    }
  });
});

test.describe("US-MOT-54 glow-orb: what the assistant is doing", () => {
  test.use({ colorScheme: "dark" });

  for (const style of styles)
    test(`${style}: each state has a still shape of its own, and level shows`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      const look = async (query: string) => {
        const field = await openAlone(page, "glow-orb", `style=${style}&quietZone=off&${query}`);
        return patches(field, 48, 24);
      };
      const shapes: number[][][] = [];
      for (const state of ["idle", "listening", "thinking", "speaking"])
        shapes.push(await look(`state=${state}&level=0.9`));
      for (const [i, one] of shapes.entries())
        for (const [j, other] of shapes.slice(i + 1).entries())
          expect.soft(apart(one, other), `${i} and ${i + 1 + j}`).toBeGreaterThan(0.25);
      for (const state of ["listening", "speaking"])
        expect
          .soft(
            apart(await look(`state=${state}&level=0.1`), await look(`state=${state}&level=1`)),
            state,
          )
          .toBeGreaterThan(0.25);
    });

  test("every style is clear in a 64 px box", async ({ page }) => {
    for (const style of styles) {
      const field = await openAlone(page, "glow-orb", `style=${style}&${still}`);
      await field.evaluate((element) => {
        for (const child of element.children)
          if (!child.matches("[aria-hidden=true]")) (child as HTMLElement).style.display = "none";
        const set = { width: "64px", height: "64px", minHeight: "0", padding: "0", flex: "none" };
        Object.assign((element as HTMLElement).style, set);
      });
      await expect.poll(() => field.locator("canvas").evaluate((one) => one.clientWidth)).toBe(64);
      const small = lightness(await settled(field));
      expect.soft(most(small), style).toBeGreaterThan(90);
      // It neither runs over the box nor fills it: the corners are empty.
      const corners = [0, 1, 22, 23, 264, 265, 286, 287].map((i) => small[i] ?? 0);
      expect.soft(mean(corners), style).toBeLessThan(45);
    }
  });

  test("a level of 0 in the playground leaves the voice a rhythm of its own", async ({ page }) => {
    const field = await openAlone(page, "glow-orb", "style=rings&state=speaking&quietZone=off");
    const first = await patches(field);
    await expect.poll(async () => apart(first, await patches(field))).toBeGreaterThan(0.3);
    await expect(onStage(page, "glow-orb")).toHaveAttribute("data-orb", "rings");
    await drawing(field);
  });
});
