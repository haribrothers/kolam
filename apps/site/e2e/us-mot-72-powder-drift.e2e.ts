import { expect, type Locator, test } from "@playwright/test";
import { controls } from "../../../packages/ui/src/powder-drift/controls";
import { controlsByStyle, controlsWith } from "../../../packages/ui/src/powder-drift/looks";
import { powderDriftPresets } from "../../../packages/ui/src/powder-drift/presets";
import { powderDriftDefaults } from "../../../packages/ui/src/powder-drift/styles";
import { libraryViewport } from "./support/library-rules";
import { apart, lightness, patches, settled } from "./support/patches";
import { openAlone, testShaderStyles } from "./support/shader-styles";

/** Each style and the preset it starts from in the playground. */
const homes = {
  powder: "kolam-powder",
  petals: "marigold",
  stars: "night-flight",
  beads: "goli-marbles",
  flakes: "himalaya-snow",
  dashes: "peacock-ring",
};

/** What the address must also say for a control to show, where the style's own preset hides it. */
const needs = Object.fromEntries(
  Object.entries(homes).map(([style, home]) => {
    const look: Record<string, unknown> = {
      ...powderDriftDefaults,
      ...powderDriftPresets[home as keyof typeof powderDriftPresets],
    };
    return [
      style,
      Object.fromEntries(
        Object.entries(controlsWith)
          .filter(([, { prop, values }]) => !values.includes(String(look[prop])))
          .map(([name, { prop, values }]) => [name, `${prop}=${values[0]}`]),
      ),
    ];
  }),
);

testShaderStyles({
  story: "US-MOT-72",
  item: "powder-drift",
  component: "PowderDrift",
  mark: "data-specks",
  homes,
  presets: powderDriftPresets,
  controls,
  controlsByStyle,
  needs,
  // How they move and answer, which a still frame doesn't show; the tests below look at those
  // that make the fuller styles what they are.
  unseen: [
    "wind",
    "sway",
    "gravity",
    "bounce",
    "wallBounce",
    "friction",
    "grab",
    "clickBurst",
    "intro",
    "pointer",
    "pointerStrength",
    "pointerRadius",
    "autoMove",
    "accumulate",
    "turn",
    "ringPull",
    "lightColor",
  ],
  canvas: ["powder", "petals", "flakes"],
  restless: ["powder", "petals"],
  sparse: true,
});

const still = "speed=0&intro=none&quietZone=off";
const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
/** The share of patches with something in them. */
const filled = (light: number[], over = 40) =>
  light.filter((value) => value > over).length / light.length;

async function view(field: Locator, across = 48, down = 24) {
  const picture = await patches(field, across, down);
  return { picture, light: lightness(picture), across, down };
}

test.describe("US-MOT-72 powder-drift: what each fuller style shows", () => {
  test.use({ colorScheme: "dark", viewport: libraryViewport });

  test("beads in a box: large shaded balls pile through the whole box, lit on top and dark below", async ({
    page,
  }) => {
    const field = await openAlone(page, "powder-drift", `style=beads&fill=box&${still}`);
    const { light, across, down } = await view(field);
    // Balls fill most of the box, not a few specks.
    expect(filled(light)).toBeGreaterThan(0.6);
    // A ball is truly round and shaded: patches inside the pile run from bright to dark.
    const values = [...light].sort((a, b) => a - b);
    expect(
      (values[Math.floor(values.length * 0.9)] ?? 0) -
        (values[Math.floor(values.length * 0.3)] ?? 0),
    ).toBeGreaterThan(40);
    // They pile from the floor up: the bottom rows are at least as full as the top ones.
    const row = (y: number) => mean(light.slice(y * across, (y + 1) * across));
    expect(row(down - 2)).toBeGreaterThan(row(0) * 0.8);
  });

  test("beads in a box: a ball can be picked up and thrown, and a shake throws them all", async ({
    page,
  }) => {
    const field = await openAlone(
      page,
      "powder-drift",
      "style=beads&fill=box&intro=none&quietZone=off",
    );
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    const before = await settled(field);
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.8);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.2, { steps: 12 });
    await page.mouse.up();
    await expect
      .poll(async () => apart(before, await patches(field)), { timeout: 5_000 })
      .toBeGreaterThan(1);
    await expect(field.getByRole("button", { name: "Shake" })).toBeVisible();
    await expect(field.getByRole("group", { name: "Box of balls" })).toBeAttached();
  });

  test("stars in flight: hundreds of stars, and a click streaks them for about a second", async ({
    page,
  }) => {
    const field = await openAlone(page, "powder-drift", "style=stars&motion=fly&quietZone=off");
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    const sky = await view(field, 96, 48);
    // Specks all over, not a few in a row: lit patches in most of the box's columns.
    const columns = Array.from({ length: sky.across }, (_, x) =>
      Array.from({ length: sky.down }, (__, y) => sky.light[y * sky.across + x] ?? 0).some(
        (v) => v > 30,
      ),
    );
    expect(columns.filter(Boolean).length / sky.across).toBeGreaterThan(0.5);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(400);
    const streaked = await view(field, 96, 48);
    expect(filled(streaked.light, 30)).toBeGreaterThan(filled(sky.light, 30) * 1.5);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 200);
    await expect
      .poll(async () => filled((await view(field, 96, 48)).light, 30), { timeout: 6_000 })
      .toBeLessThan(filled(streaked.light, 30));
  });

  test("flakes: crisp pixel snow with dark between, and drifts along the bottom with accumulate", async ({
    page,
  }) => {
    const field = await openAlone(page, "powder-drift", "style=flakes&quietZone=off");
    // Real pixels, never smoothed: most of the canvas's pixels are either empty or fully lit.
    const crisp = await field.locator("canvas").evaluate((canvas: HTMLCanvasElement) => {
      const copy = document.createElement("canvas");
      [copy.width, copy.height] = [canvas.width, canvas.height];
      const pen = copy.getContext("2d");
      if (!pen) return 0;
      pen.drawImage(canvas, 0, 0);
      const { data } = pen.getImageData(0, 0, copy.width, copy.height);
      let [lit, partial] = [0, 0];
      for (let i = 3; i < data.length; i += 4) {
        const a = data[i] ?? 0;
        if (a > 0) lit++;
        // A flake's pixel is whole: it has the alpha its depth gives it, the same all over.
        const left = data[i - 4] ?? 0;
        if (a > 0 && left > 0 && Math.abs(a - left) > 8) partial++;
      }
      return lit > 0 ? 1 - partial / lit : 0;
    });
    expect(crisp).toBeGreaterThan(0.8);
    const { light } = await view(field);
    expect(filled(light, 30)).toBeLessThan(0.6);
    // The still frame shows the drifts grown.
    await page.emulateMedia({ reducedMotion: "reduce" });
    const drifts = await openAlone(page, "powder-drift", "preset=gulmarg-drifts&quietZone=off");
    const piled = await view(drifts);
    const bottom = piled.light.slice(piled.across * (piled.down - 1));
    expect(mean(bottom)).toBeGreaterThan(mean(piled.light.slice(0, piled.across)));
  });

  test("dashes: a broad waving ring round the pointer, empty inside, that follows it", async ({
    page,
  }) => {
    const field = await openAlone(page, "powder-drift", `style=dashes&${still}`);
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    const ring = await view(field);
    const at = (x: number, y: number) =>
      ring.light[Math.floor(y * ring.down) * ring.across + Math.floor(x * ring.across)] ?? 0;
    // Its middle is empty and its band is lit.
    expect(at(0.5, 0.5)).toBeLessThan(25);
    expect(Math.max(...ring.light)).toBeGreaterThan(60);
    await page.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.5, { steps: 6 });
    await expect
      .poll(async () => apart(ring.picture, (await view(field)).picture), { timeout: 5_000 })
      .toBeGreaterThan(2);
  });
});
