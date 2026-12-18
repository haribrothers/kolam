// Draws any moment of the wash at any size, for the site's downloads. Never installed.
import { tokenColor } from "../../system/color";
import { elementsFrame, ink, phase } from "../../system/frame";
import { createFrame as createGrain } from "../grain/frame";
import { type ColourWashProps, washFade, washGap, washGoo, washPaths, washReach } from "./styles";

type Look = Required<
  Pick<
    ColourWashProps,
    "style" | "slats" | "blend" | "grain" | "color1" | "color2" | "color3" | "strength" | "speed"
  >
>;

export const createFrame = elementsFrame<Look>({
  // The grain's colour comes after the pools'.
  colors: (look) => [look.color1, look.color2, look.color3, "foreground"].map(tokenColor),
  period: (look, { ambient }) => ambient / look.speed,
  paint(pen, { time, still, ambient, ease }, scene) {
    const { settings: look, palette, width, height, ratio } = scene;
    const at = still ? 0 : phase(time, ambient / look.speed);
    const reach = washReach * Math.max(width, height);
    for (const [index, places] of washPaths.entries()) {
      const color = palette.colors[index] ?? palette.text;
      // The keyframes sit at 0, 33, 67 and 100%.
      const [first, second, third] = places;
      const [from, to, start, length] =
        at < 0.33
          ? ([first, second, 0, 0.33] as const)
          : at < 0.67
            ? ([second, third, 0.33, 0.34] as const)
            : ([third, first, 0.67, 0.33] as const);
      const share = ease((at - start) / length);
      const between = (one: number, other: number) => one + (other - one) * share;
      const cx = between(from[0], to[0]) * width;
      const cy = between(from[1], to[1]) * height;
      const r = between(from[2], to[2]) * reach;
      const light = pen.createRadialGradient(cx, cy, 0, cx, cy, r);
      for (const [out, strong] of washFade) light.addColorStop(out, ink(color, strong));
      pen.fillStyle = light;
      pen.fillRect(0, 0, width, height);
    }
    if (look.blend === "gooey") {
      const { canvas } = pen;
      const image = pen.getImageData(0, 0, canvas.width, canvas.height);
      const { data } = image;
      const [times, less] = washGoo;
      for (let i = 3; i < data.length; i += 4) data[i] = (data[i] as number) * times - less * 255;
      pen.putImageData(image, 0, 0);
    }
    if (look.style === "blinds") {
      const slat = width / look.slats;
      const blinds = document.createElement("canvas");
      blinds.width = Math.max(1, Math.round(slat * ratio));
      blinds.height = 1;
      const one = blinds.getContext("2d");
      if (one) {
        const light = one.createLinearGradient(0, 0, blinds.width, 0);
        for (const [x, strong] of [
          [0, washGap],
          [0.5, 1],
          [1, washGap],
        ] as const) {
          light.addColorStop(x, ink([0, 0, 0], strong));
        }
        one.fillStyle = light;
        one.fillRect(0, 0, blinds.width, 1);
        const mask = pen.createPattern(blinds, "repeat");
        mask?.setTransform(new DOMMatrix().scale(slat / blinds.width, 1));
        pen.globalCompositeOperation = "destination-in";
        pen.fillStyle = mask ?? "";
        pen.fillRect(0, 0, width, height);
      }
    }
    // The strength goes over everything drawn so far, as the component's opacity does.
    pen.globalCompositeOperation = "destination-in";
    pen.fillStyle = ink([0, 0, 0], look.strength);
    pen.fillRect(0, 0, width, height);
    pen.globalCompositeOperation = "source-over";
    if (look.grain) {
      const film = document.createElement("canvas");
      film.width = pen.canvas.width;
      film.height = pen.canvas.height;
      const colors = palette.colors.slice(3);
      createGrain(film)?.draw({
        ...scene,
        palette: { ...palette, colors },
        settings: { opacity: 6, size: 1, color: "foreground" },
      });
      pen.drawImage(film, 0, 0, width, height);
    }
  },
});
