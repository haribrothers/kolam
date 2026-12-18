import type { Locator } from "@playwright/test";

/**
 * The least contrast of `foreground` and `muted-foreground` text against what a background draws
 * under the content marked `data-quiet`, read from a picture of it with the text hidden.
 */
export async function textContrast(background: Locator): Promise<number> {
  const marked = background.locator("[data-quiet]").first();
  await marked.evaluate((element: HTMLElement) => element.style.setProperty("opacity", "0"));
  const shot = (await marked.screenshot({ animations: "allow", scale: "css" })).toString("base64");
  await marked.evaluate((element: HTMLElement) => element.style.removeProperty("opacity"));
  return background.evaluate(async (root, base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
    const canvas = new OffscreenCanvas(image.width, image.height);
    const pen = canvas.getContext("2d") as OffscreenCanvasRenderingContext2D;
    const colour = (value: string) => {
      const probe = document.createElement("i");
      probe.style.color = value;
      root.append(probe);
      pen.clearRect(0, 0, 1, 1);
      pen.fillStyle = getComputedStyle(probe).color;
      pen.fillRect(0, 0, 1, 1);
      probe.remove();
      return [...pen.getImageData(0, 0, 1, 1).data.slice(0, 3)];
    };
    const luminance = (rgb: readonly number[]) => {
      const [r = 0, g = 0, b = 0] = rgb.map((channel) => {
        const share = channel / 255;
        return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const texts = ["var(--foreground)", "var(--muted-foreground)"].map((v) => luminance(colour(v)));
    pen.clearRect(0, 0, 1, 1);
    pen.drawImage(image, 0, 0);
    const { data } = pen.getImageData(0, 0, image.width, image.height);
    let [darkest, lightest] = [1, 0];
    for (let i = 0; i < data.length; i += 4) {
      const one = luminance([data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0]);
      darkest = Math.min(darkest, one);
      lightest = Math.max(lightest, one);
    }
    const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    return Math.min(...texts.flatMap((text) => [ratio(text, darkest), ratio(text, lightest)]));
  }, shot);
}
