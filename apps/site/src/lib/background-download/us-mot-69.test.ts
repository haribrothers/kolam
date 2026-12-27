import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { pagePolicy } from "../content-security-policy";
import { gifDelay, spreadPixels } from "./gif";
import { fileName, fitSize, formats, lengthsOf, loopPlan, parseSize, sizes } from "./options";

const src = fileURLToPath(new URL("../../", import.meta.url));
const repo = path.join(src, "../../..");

describe("US-MOT-69 the files a background downloads as", () => {
  it("samples a GIF's colours as they are, so a small dot keeps its own in the palette", () => {
    const [width, height] = [1280, 720];
    const frame = new Uint8ClampedArray(width * height * 4).fill(255);
    // Grey dots of 6 px, 64 px apart.
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++)
        if (x % 64 < 6 && y % 64 < 6) frame.fill(160, (y * width + x) * 4, (y * width + x) * 4 + 3);
    const picked = spreadPixels(frame, width);
    const reds = Array.from({ length: picked.length / 4 }, (_, index) => picked[index * 4]);
    expect(new Set(reds)).toEqual(new Set([255, 160]));
    expect(reds.filter((red) => red === 160).length).toBeGreaterThan(50);
    expect(reds.length).toBeLessThan(20_000);
  });

  it("offers four sizes, and names a file after the item and its size", () => {
    expect(sizes).toEqual(["1920x1080", "2560x1440", "1080x1080", "1080x1920"]);
    expect(fileName("dawn-rays", "mp4", { width: 1080, height: 1920 })).toBe(
      "dawn-rays-1080x1920.mp4",
    );
  });

  it("makes a picture up to 3840 × 2160, either way up", () => {
    expect(fitSize("jpg", { width: 3840, height: 2160 })).toEqual({ width: 3840, height: 2160 });
    expect(fitSize("png", { width: 2160, height: 3840 })).toEqual({ width: 2160, height: 3840 });
    expect(fitSize("jpg", { width: 7680, height: 4320 })).toEqual({ width: 3840, height: 2160 });
  });

  it("makes an MP4 at 30 frames a second, up to 1920 × 1920, in even sizes", () => {
    expect(formats.mp4.fps).toBe(30);
    expect(fitSize("mp4", parseSize("1920x1080"))).toEqual({ width: 1920, height: 1080 });
    expect(fitSize("mp4", { width: 1920, height: 1920 })).toEqual({ width: 1920, height: 1920 });
    expect(fitSize("mp4", parseSize("2560x1440"))).toEqual({ width: 1920, height: 1080 });
    expect(fitSize("mp4", { width: 801, height: 333 })).toEqual({ width: 800, height: 332 });
    expect(lengthsOf("mp4")).toEqual([3, 6, 10]);
  });

  it("makes a GIF at 15 frames a second, at most 1280 px on its longer side, for up to 6 s", () => {
    expect(formats.gif.fps).toBe(15);
    expect(fitSize("gif", parseSize("1920x1080"))).toEqual({ width: 1280, height: 720 });
    expect(fitSize("gif", parseSize("1080x1920"))).toEqual({ width: 720, height: 1280 });
    expect(lengthsOf("gif")).toEqual([3, 6]);
    // A GIF counts in hundredths of a second; the frames still add up to the length.
    const delays = Array.from({ length: 45 }, (_, index) => gifDelay(index, 15));
    expect(delays.reduce((sum, delay) => sum + delay, 0)).toBe(3000);
  });

  it("gives a background that repeats a whole number of cycles", () => {
    for (const [seconds, period] of [
      [3, 3],
      [3, 3.2],
      [6, 3.2],
      [10, 3.2],
      [6, 1.6],
    ] as const) {
      const { frames, step, blend } = loopPlan(seconds, 30, period);
      expect(blend).toBe(0);
      expect(frames).toBe(seconds * 30);
      const cycles = (frames * step) / period;
      expect(cycles).toBeCloseTo(Math.round(cycles), 6);
      // Its time is stretched by no more than a third.
      expect(step * 30).toBeGreaterThanOrEqual(0.75);
      expect(step * 30).toBeLessThanOrEqual(1.34);
    }
  });

  it("blends half a second of any other, or of one whose cycle doesn't fit", () => {
    expect(loopPlan(6, 30, undefined)).toEqual({ frames: 180, step: 1 / 30, blend: 15 });
    expect(loopPlan(3, 30, 12).blend).toBe(15);
    expect(loopPlan(3, 15, undefined).blend).toBe(8);
  });

  it("may show a clip made in the page, and sends nothing to another place", () => {
    const policy = pagePolicy({ always: [], pages: {}, bundlerOrigin: "" }, "/backgrounds", 200);
    expect(policy).toContain("media-src 'self' blob:");
    expect(policy).toContain("connect-src 'self'");
  });

  it("keeps the writers to the site: no package and no registry item uses them", () => {
    for (const folder of readdirSync(path.join(repo, "packages"))) {
      let manifest = "";
      try {
        manifest = readFileSync(path.join(repo, "packages", folder, "package.json"), "utf8");
      } catch {
        continue;
      }
      expect(manifest, folder).not.toMatch(/"(mediabunny|gifenc)"/);
    }
    // They load from the two writers only, and those load on demand.
    const imports = (file: string) => readFileSync(path.join(src, file), "utf8");
    expect(imports("lib/background-download/mp4.ts")).toMatch(/await import\("mediabunny"\)/);
    expect(imports("lib/background-download/gif.ts")).toMatch(/new Worker\(/);
    expect(imports("lib/background-download/make.ts")).not.toMatch(/from "\.\/(mp4|gif)"/);
    const button = imports("components/background-download/background-download.tsx");
    const fixed = [...button.matchAll(/^import (?!type)[^;]+from "([^"]+)"/gm)].map(
      ([, from]) => from,
    );
    expect(fixed).toEqual(["@internal/ui/components/button", "react", "@/components/site/icons"]);
  });
});
