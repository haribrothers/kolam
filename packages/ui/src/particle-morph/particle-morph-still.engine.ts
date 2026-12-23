// The finished shape in still dots, for whoever has asked for less motion or has no WebGL2. It is
// drawn once on a plain canvas, from the same places the moving ones end at.
import { tokenColor } from "../../system/color";
import { readQuietColors } from "../../system/quiet-zone";
import { everySixth } from "./particle-morph-cloud.engine";
import { placesFor, type Subject } from "./particle-morph-picture.engine";
import type { ParticleLook } from "./styles";

export async function drawStill(
  canvas: HTMLCanvasElement,
  subject: Subject,
  { count, size, mark, blend }: Pick<ParticleLook, "count" | "size" | "mark" | "blend">,
  colors: readonly [string, string],
  current: () => boolean,
): Promise<void> {
  const box = [canvas.clientWidth, canvas.clientHeight] as const;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  if (box[0] < 2) return;
  const places = await placesFor(subject, count, box);
  const pen = canvas.getContext("2d");
  if (!pen || !current()) return;
  canvas.width = Math.round(box[0] * ratio);
  canvas.height = Math.round(box[1] * ratio);
  pen.scale(ratio, ratio);
  pen.translate(box[0] / 2, box[1] / 2);
  const n = places.length / 3;
  for (const highlight of [false, true]) {
    pen.fillStyle = colors[highlight ? 1 : 0];
    for (let i = 0; i < n; i += 1) {
      const [x = 0, y = 0, angle = 0] = places.subarray(i * 3, i * 3 + 3);
      const share = Math.min(1, Math.max(0, x / (box[0] * 0.6) + 0.5));
      if (blend === "across") pen.globalAlpha = highlight ? share : 1;
      else if (everySixth(i) !== highlight) continue;
      pen.save();
      pen.translate(x, y);
      if (mark === "pulli") {
        pen.beginPath();
        pen.arc(0, 0, size / 2, 0, Math.PI * 2);
        pen.fill();
      } else {
        if (mark === "stroke") pen.rotate(angle);
        const long = mark === "stroke" ? size * 3.6 : size;
        const thick = mark === "stroke" ? size * 0.7 : size;
        pen.fillRect(-long / 2, -thick / 2, long, thick);
      }
      pen.restore();
    }
  }
}

/** The two colours as the canvas can paint them, read where it stands on the page. */
export function readColors(node: HTMLElement, colors: readonly [string, string]): [string, string] {
  const read = readQuietColors(node, colors.map(tokenColor))?.map(
    (ink) =>
      `#${ink
        .slice(0, 3)
        .map((part) => Math.round(part).toString(16).padStart(2, "0"))
        .join("")}`,
  );
  return [read?.[0] ?? "currentColor", read?.[1] ?? "currentColor"];
}
