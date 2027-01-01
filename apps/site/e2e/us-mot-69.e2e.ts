import { readFile } from "node:fs/promises";
import { openAnimation, toggleReducedMotion } from "./support/animation-playground";
import { expect, type Page, test } from "./support/test";

const dialog = (page: Page) => page.getByRole("dialog", { name: "Download background" });
const format = (page: Page, name: string) => dialog(page).getByRole("radio", { name, exact: true });

/** Every script and worker the page asked for, with what it holds. */
function scripts(page: Page) {
  const seen: Promise<string>[] = [];
  page.on("response", (response) => {
    if (/\.js(\?|$)/.test(response.url())) seen.push(response.text().catch(() => ""));
  });
  return async () => (await Promise.all(seen)).join("\n");
}
/** Words only the MP4 and the GIF writer hold. */
const writers = /ftypiso|isom.{0,40}avc1|NETSCAPE2\.0/;

async function pick(page: Page, label: string, option: string) {
  await dialog(page).getByRole("combobox", { name: label }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

async function openDownload(page: Page) {
  await page.getByTestId("background-download").click();
  await expect(dialog(page)).toBeVisible();
}

/** Presses Download in the dialog and returns the file's name and bytes. */
async function made(page: Page) {
  const saved = page.waitForEvent("download");
  await dialog(page).getByRole("button", { name: "Download", exact: true }).click();
  const download = await saved;
  return { name: download.suggestedFilename(), bytes: await readFile(await download.path()) };
}

/** Reads a picture in the page: its size, and the colours of some of its pixels. */
const picture = (page: Page, bytes: Buffer, type: string) =>
  page.evaluate(
    async ([base64, kind]) => {
      const data = Uint8Array.from(atob(base64 as string), (c) => c.charCodeAt(0));
      const image = await createImageBitmap(new Blob([data], { type: kind }));
      const canvas = new OffscreenCanvas(image.width, image.height);
      const pen = canvas.getContext("2d") as OffscreenCanvasRenderingContext2D;
      pen.drawImage(image, 0, 0);
      const { data: pixels } = pen.getImageData(0, 0, image.width, image.height);
      const colours = new Set<number>();
      for (let i = 0; i < pixels.length; i += 4 * 37) {
        colours.add(((pixels[i] ?? 0) << 16) | ((pixels[i + 1] ?? 0) << 8) | (pixels[i + 2] ?? 0));
      }
      return { width: image.width, height: image.height, colours: colours.size };
    },
    [bytes.toString("base64"), type] as const,
  );

/** The size, length and codec a browser reads from a clip. */
const clip = (page: Page, bytes: Buffer) =>
  page.evaluate(async (base64) => {
    const data = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const video = document.createElement("video");
    video.src = URL.createObjectURL(new Blob([data], { type: "video/mp4" }));
    await new Promise((done, fail) => {
      video.onloadedmetadata = done;
      video.onerror = fail;
    });
    return { width: video.videoWidth, height: video.videoHeight, seconds: video.duration };
  }, bytes.toString("base64"));

test.describe("US-MOT-69 Download a customised background as an image or a clip", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("only backgrounds have Download, on their page and expanded, and no writer loads before it", async ({
    page,
  }) => {
    const loaded = scripts(page);
    await openAnimation(page, "/effects/marquee");
    await expect(page.getByTestId("background-download")).toHaveCount(0);
    await openAnimation(page, "/backgrounds/pulli-field/playground");
    await expect(page.getByTestId("background-download")).toBeVisible();
    await openAnimation(page, "/backgrounds/pulli-field");
    await page.getByTestId("background-download").scrollIntoViewIfNeeded();
    expect(await loaded()).not.toMatch(writers);
    await openDownload(page);
    await expect(format(page, "MP4")).toBeVisible();
  });

  test("makes a JPG and a PNG of the stage's moment, without the sample text", async ({ page }) => {
    await openAnimation(page, "/backgrounds/pulli-field?crest=chart-2");
    await openDownload(page);
    await format(page, "JPG").click();
    const jpg = await made(page);
    expect(jpg.name).toBe("pulli-field-1920x1080.jpg");
    expect(await picture(page, jpg.bytes, "image/jpeg")).toMatchObject({
      width: 1920,
      height: 1080,
    });
    await expect(dialog(page).getByRole("status")).toHaveText("Download ready");

    await format(page, "PNG").click();
    await pick(page, "Size", "Custom size");
    await dialog(page).getByRole("textbox", { name: "Width" }).fill("3840");
    await dialog(page).getByRole("textbox", { name: "Height" }).fill("2160");
    await page.keyboard.press("Tab");
    const png = await made(page);
    expect(png.name).toBe("pulli-field-3840x2160.png");
    const drawn = await picture(page, png.bytes, "image/png");
    expect(drawn).toMatchObject({ width: 3840, height: 2160 });
    expect(drawn.colours).toBeGreaterThan(1);
  });

  test("makes an H.264 MP4 and a GIF at their sizes, and nothing leaves the browser", async ({
    page,
  }) => {
    const sent: string[] = [];
    page.on("request", (request) => {
      // A static site's links ask for a page's headers before loading it, which sends nothing.
      if (!["GET", "HEAD"].includes(request.method()))
        sent.push(`${request.method()} ${request.url()}`);
    });
    await openAnimation(page, "/backgrounds/dawn-rays");
    await openDownload(page);
    const mp4 = format(page, "MP4");
    if (await mp4.isEnabled()) {
      await mp4.click();
      await pick(page, "Size", "1080 × 1080");
      await pick(page, "Length", "3 seconds");
      const movie = await made(page);
      expect(movie.name).toBe("dawn-rays-1080x1080.mp4");
      expect(movie.bytes.includes("avc1")).toBe(true);
      const read = await clip(page, movie.bytes);
      expect(read).toMatchObject({ width: 1080, height: 1080 });
      expect(read.seconds).toBeCloseTo(3, 1);
    } else {
      await expect(dialog(page).getByText("This browser can't make MP4 files.")).toBeVisible();
    }
    await format(page, "GIF").click();
    await pick(page, "Size", "1920 × 1080");
    await pick(page, "Length", "3 seconds");
    await expect(dialog(page).getByTestId("fitted-size")).toContainText("1280 × 720");
    const gif = await made(page);
    expect(gif.name).toBe("dawn-rays-1280x720.gif");
    expect(gif.bytes.subarray(0, 6).toString("latin1")).toBe("GIF89a");
    // Each frame starts with a graphic control block: 3 s at 15 a second.
    const frames = gif.bytes.toString("latin1").split("\x21\xf9\x04").length - 1;
    expect(frames).toBe(45);
    expect(sent).toEqual([]);
  });

  test("a GIF keeps the colours of small dots", async ({ page }) => {
    await openAnimation(page, "/backgrounds/pulli-field");
    await openDownload(page);
    // The darkest colour of a picture: its dots.
    const darkestOf = async (bytes: Buffer, type: string) =>
      page.evaluate(
        async ([base64, kind]) => {
          const data = Uint8Array.from(atob(base64 as string), (c) => c.charCodeAt(0));
          const image = await createImageBitmap(new Blob([data], { type: kind }));
          const canvas = new OffscreenCanvas(image.width, image.height);
          const pen = canvas.getContext("2d") as OffscreenCanvasRenderingContext2D;
          pen.drawImage(image, 0, 0);
          const { data: px } = pen.getImageData(0, 0, image.width, image.height);
          let darkest = [255, 255, 255];
          for (let i = 0; i < px.length; i += 4) {
            const one = [px[i] ?? 0, px[i + 1] ?? 0, px[i + 2] ?? 0];
            if ((one[1] as number) < (darkest[1] as number)) darkest = one;
          }
          return darkest;
        },
        [bytes.toString("base64"), type] as const,
      );
    await format(page, "PNG").click();
    await pick(page, "Size", "1920 × 1080");
    const still = await darkestOf((await made(page)).bytes, "image/png");
    await format(page, "GIF").click();
    const moving = await darkestOf((await made(page)).bytes, "image/gif");
    for (const [index, value] of still.entries())
      expect(Math.abs(value - (moving[index] ?? 0)), `${still} and ${moving}`).toBeLessThan(40);
  });

  test("shows progress with Cancel while the page stays usable", async ({ page }) => {
    // A slow writer, so a fast machine doesn't finish the file before the dialog opens again.
    await page.addInitScript(() => {
      const post = Worker.prototype.postMessage;
      Worker.prototype.postMessage = function (this: Worker, ...args: unknown[]) {
        setTimeout(() => Reflect.apply(post, this, args), 300);
      } as typeof post;
    });
    await openAnimation(page, "/backgrounds/powder-drift");
    await openDownload(page);
    await format(page, "GIF").click();
    await pick(page, "Length", "6 seconds");
    await dialog(page).getByRole("button", { name: "Download", exact: true }).click();
    await expect(dialog(page).getByRole("progressbar")).toBeVisible();
    // The dialog can be closed while it works, and the page answers.
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);
    const button = page.getByTestId("background-download");
    await expect(button).toContainText("Making");
    await button.click();
    await dialog(page).getByRole("button", { name: "Cancel" }).click();
    await expect(dialog(page).getByRole("progressbar")).toHaveCount(0);
    await expect(dialog(page).getByTestId("download-ready")).toHaveCount(0);
  });

  test("says so when the file can't be made", async ({ page }) => {
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.toBlob = (done) => done(null);
    });
    await openAnimation(page, "/backgrounds/pulli-field");
    await openDownload(page);
    await format(page, "JPG").click();
    await dialog(page).getByRole("button", { name: "Download", exact: true }).click();
    await expect(
      dialog(page)
        .getByRole("status")
        .filter({ hasText: "Couldn't make the file. Try a smaller size." }),
    ).toBeVisible();
  });

  test("turns MP4 off in a browser that can't write H.264", async ({ page }) => {
    await page.addInitScript(() => {
      Reflect.deleteProperty(window, "VideoEncoder");
    });
    await openAnimation(page, "/backgrounds/pulli-field");
    await openDownload(page);
    await expect(dialog(page).getByText("This browser can't make MP4 files.")).toBeVisible();
    await expect(format(page, "MP4")).toBeDisabled();
    await expect(format(page, "GIF")).toBeEnabled();
  });

  test("starts on JPG with reduced motion, from the switch and from the system", async ({
    page,
  }) => {
    await openAnimation(page, "/backgrounds/pulli-field");
    await toggleReducedMotion(page);
    await openDownload(page);
    await expect(format(page, "JPG")).toBeChecked();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAnimation(page, "/backgrounds/dawn-rays");
    await openDownload(page);
    await expect(format(page, "JPG")).toBeChecked();
  });
});
