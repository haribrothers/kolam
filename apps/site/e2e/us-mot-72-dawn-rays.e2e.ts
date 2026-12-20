import { expect, type Locator, type Page, test } from "@playwright/test";
import { controls } from "../../../packages/ui/src/dawn-rays/controls";
import { controlsByStyle, controlsWith } from "../../../packages/ui/src/dawn-rays/looks";
import { dawnRaysHomes, dawnRaysPresets } from "../../../packages/ui/src/dawn-rays/presets";
import { libraryViewport } from "./support/library-rules";
import { apart, drawing, lightness, patches } from "./support/patches";
import { openAlone, testShaderStyles } from "./support/shader-styles";

const homes = {
  top: dawnRaysHomes.top ?? "doorway",
  pillar: dawnRaysHomes.pillar ?? "temple-lamp",
};

testShaderStyles({
  story: "US-MOT-72",
  item: "dawn-rays",
  component: "DawnRays",
  mark: "data-origin",
  prop: "origin",
  homes,
  presets: dawnRaysPresets,
  controls,
  controlsByStyle,
  needs: {
    top: Object.fromEntries(
      Object.entries(controlsWith).map(([name, { prop, values }]) => [
        name,
        `${prop}=${values[0]}`,
      ]),
    ),
  },
  // How it moves and answers, and grain too fine for patches; the tests below look at the pillar
  // and the dust in pixels.
  unseen: [
    "turn",
    "flow",
    "fadeIn",
    "grain",
    "sparkle",
    "sparkleSize",
    "pointerShadow",
    "clickPulse",
  ],
  touch: "clickPulse=true",
});

const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
const [across, down] = [96, 48];
async function view(field: Locator) {
  const picture = await patches(field, across, down);
  return { picture, light: lightness(picture) };
}
const column = (light: number[], x: number) =>
  mean(Array.from({ length: down }, (_, y) => light[y * across + x] ?? 0));

/** The share of the canvas's pixels that are all but white, read from a picture of it. */
async function whiteShare(page: Page, field: Locator) {
  const png = (await field.locator("canvas").screenshot()).toString("base64");
  return page.evaluate(async (base64) => {
    // The page's content policy allows pictures from data, but not fetching them.
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = new OffscreenCanvas(image.width, image.height);
    const pen = canvas.getContext("2d");
    pen?.drawImage(image, 0, 0);
    const data = pen?.getImageData(0, 0, image.width, image.height).data ?? [];
    let white = 0;
    for (let i = 0; i < data.length; i += 4)
      if (Math.min(data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0) > 225) white++;
    return white / Math.max(1, data.length / 4);
  }, png);
}

test.describe("US-MOT-72 dawn-rays: the pillar and the dust", () => {
  test.use({ colorScheme: "dark", viewport: libraryViewport });

  test("pillar: one leaning column about a quarter wide, empty on both sides, with bright strands", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const field = await openAlone(page, "dawn-rays", "origin=pillar&quietZone=off");
    const { light } = await view(field);
    // Its top lies to one side of its foot: it leans.
    const lit = (y: number) => {
      const row = light.slice(y * across, (y + 1) * across);
      const total = row.reduce((sum, value) => sum + value, 0) || 1;
      return row.reduce((sum, value, x) => sum + value * x, 0) / total / across;
    };
    expect(Math.abs(lit(4) - lit(down - 5))).toBeGreaterThan(0.12);
    // Both sides of the box are all but empty: under a tenth of full light.
    expect(column(light, 2)).toBeLessThan(25);
    expect(column(light, across - 3)).toBeLessThan(25);
    // White-hot strands: thin lines of pixels are almost white, and no wide flat block is.
    const hot = await whiteShare(page, field);
    expect(hot).toBeGreaterThan(0.0005);
    expect(hot).toBeLessThan(0.08);
  });

  test("pillar: a click sends a soft surge up it that never turns the box white", async ({
    page,
  }) => {
    const field = await openAlone(
      page,
      "dawn-rays",
      "origin=pillar&speed=0&clickPulse=true&quietZone=off",
    );
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    // While it times the graphics card it is out of sight and doesn't hear clicks, which on a busy
    // computer can take longer than all the clicks below.
    await drawing(field);
    const before = await view(field);
    // On a busy computer a surge can be over before a picture of it is taken, so it's clicked
    // again for each one.
    let after = before;
    await expect
      .poll(
        async () => {
          await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
          await page.waitForTimeout(300);
          after = await view(field);
          return apart(before.picture, after.picture);
        },
        { intervals: [100], timeout: 15_000 },
      )
      .toBeGreaterThan(0.4);
    expect(after.light.filter((value) => value > 240).length / after.light.length).toBeLessThan(
      0.1,
    );
  });

  test("dust: specks only where the rays fall, none in the dark", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const field = await openAlone(page, "dawn-rays", "dust=true&dustSize=3&quietZone=off");
    const dusty = await field.locator("canvas").screenshot();
    const plain = await (await openAlone(page, "dawn-rays", "dust=false&quietZone=off"))
      .locator("canvas")
      .screenshot();
    // Speck by speck: where they differ, the plain light underneath is lit.
    const specks = await page.evaluate(
      async ([one, two]) => {
        const read = async (png: string) => {
          // The page's content policy allows pictures from data, but not fetching them.
          const image = new Image();
          image.src = `data:image/png;base64,${png}`;
          await image.decode();
          const canvas = new OffscreenCanvas(image.width, image.height);
          const pen = canvas.getContext("2d");
          pen?.drawImage(image, 0, 0);
          return pen?.getImageData(0, 0, image.width, image.height).data ?? new Uint8ClampedArray();
        };
        const [a, b] = [await read(one), await read(two)];
        let [found, inDark] = [0, 0];
        for (let i = 0; i < a.length; i += 4) {
          const change =
            Math.abs((a[i] ?? 0) - (b[i] ?? 0)) + Math.abs((a[i + 1] ?? 0) - (b[i + 1] ?? 0));
          if (change < 60) continue;
          found++;
          if ((b[i] ?? 0) + (b[i + 1] ?? 0) + (b[i + 2] ?? 0) < 45) inDark++;
        }
        return { found, inDark };
      },
      [dusty.toString("base64"), plain.toString("base64")] as const,
    );
    expect(specks.found).toBeGreaterThan(400);
    expect(specks.inDark / specks.found).toBeLessThan(0.05);
  });
});
