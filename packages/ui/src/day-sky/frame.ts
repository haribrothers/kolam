// Draws any moment of the sky at any size, for the site's downloads. Never installed.
import { mixRgb, type Rgb } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { bezier, elementsFrame, ink } from "../../system/frame";
import {
  type DaySkyLook,
  firstLight,
  skyBands,
  skyClouds,
  skyHills,
  skyParts,
  skyStars,
  sunAt,
  sunTimes,
} from "./styles";

/** The share a part shows at a time of day. */
const shareAt = (steps: readonly (readonly [number, number])[], at: number) => {
  const next = steps.findIndex(([time]) => time >= at);
  const [from, low] = steps[next - 1] ?? steps[0] ?? [0, 0];
  const [to, high] = steps[next] ?? steps[steps.length - 1] ?? [1, 0];
  return next < 1 || to === from
    ? next < 0
      ? high
      : low
    : low + ((at - from) / (to - from)) * (high - low);
};
const up = bezier(0.3, 0.7, 0.6, 1);
const down = bezier(0.4, 0, 0.7, 0.3);

export const createFrame = elementsFrame<DaySkyLook, { at: number; still: boolean } | undefined>({
  colors: ({ color, sunColor, duskColor, skyColor }) =>
    [color, sunColor, duskColor, skyColor].map(tokenColor),
  period: ({ follow, cycle }) => (follow === "loop" ? cycle : undefined),
  // Held at the visitor's time, or with reduced motion, it is where its layer says.
  read: (host) => {
    const layer = host.querySelector<HTMLElement>(":scope > [aria-hidden]");
    const still = host.dataset.still !== undefined;
    return layer && (still || host.dataset.held !== undefined)
      ? { at: Number(layer.style.getPropertyValue("--k-at")), still }
      : undefined;
  },
  paint(pen, { time, own }, { settings: look, palette, width, height }) {
    const at = own?.at ?? (firstLight + time / look.cycle) % 1;
    const [glow, sun, dusk, sky] = [0, 1, 2, 3].map(
      (index) => palette.colors[index] ?? palette.text,
    ) as [Rgb, Rgb, Rgb, Rgb];
    const cloud = mixRgb([255, 255, 255], sky, 0.25);
    const inks = { glow, sun, dusk, sky };
    const pool = (x: number, y: number, rx: number, ry: number, stops: [number, string][]) => {
      pen.save();
      pen.translate(x, y);
      pen.scale(rx, ry);
      const light = pen.createRadialGradient(0, 0, 0, 0, 0, 1);
      for (const [stop, color] of stops) light.addColorStop(stop, color);
      pen.fillStyle = light;
      pen.fillRect(-1, -1, 2, 2);
      pen.restore();
    };
    for (const part of Object.keys(skyParts) as (keyof typeof skyParts)[]) {
      pen.globalAlpha = shareAt(skyParts[part], at) * look.strength;
      const bands = pen.createLinearGradient(0, height, 0, 0);
      for (const [name, share, high] of skyBands[part])
        bands.addColorStop(high / 100, ink(inks[name], share / 100));
      pen.fillStyle = bands;
      pen.fillRect(0, 0, width, height);
      if (part !== "night") continue;
      pen.fillStyle = ink(cloud);
      for (const [x, y, r] of skyStars) {
        pen.beginPath();
        pen.arc(x * width, y * height, r, 0, Math.PI * 2);
        pen.fill();
      }
    }
    const { rise, set } = sunTimes;
    const along = Math.min(1, Math.max(0, (at - rise) / (set - rise)));
    const x = width * (0.08 + 0.84 * along);
    const y =
      height *
      (own?.still
        ? sunAt(at).y / 100
        : along < 0.5
          ? 1.12 - 0.94 * up(along * 2)
          : 0.18 + 0.94 * down(along * 2 - 1));
    pen.globalAlpha = look.strength;
    pool(x, y, look.sunSize * 3, look.sunSize * 3, [
      [0, ink(sun, 0.6)],
      [0.35, ink(sun, 0.2)],
      [1, ink(sun, 0)],
    ]);
    pool(x, y, look.sunSize / 2, look.sunSize / 2, [
      [0, ink(mixRgb([255, 255, 255], sun, 0.6))],
      [0.94, ink(sun)],
      [1, ink(sun, 0)],
    ]);
    pen.globalAlpha = look.strength * look.clouds * shareAt(skyParts.day, at);
    for (const [cx, cy, wide, drift] of skyClouds) {
      const [rx, ry] = [(wide * width) / 2, (wide * 0.45 * height) / 2];
      pool((cx + drift * at) * width + rx, cy * height + ry, rx, ry, [
        [0, ink(cloud, 0.6)],
        [1, ink(cloud, 0)],
      ]);
    }
    pen.globalAlpha = look.strength;
    if (!look.hills) return;
    for (const [hx, hy, wide, tall, share] of skyHills) {
      pen.fillStyle = ink(mixRgb(palette.ground, sky, share / 100));
      pen.beginPath();
      pen.ellipse(
        (hx + wide / 2) * width,
        (hy + tall / 2) * height,
        (wide * width) / 2,
        (tall * height) / 2,
        0,
        0,
        Math.PI * 2,
      );
      pen.fill();
    }
  },
});
