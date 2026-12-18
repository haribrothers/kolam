// Draws any moment of the beams at any size, for the site's downloads. Never installed.
import { mixRgb } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { elementsFrame, ink, phase } from "../../system/frame";
import {
  type BeamLinesProps,
  beamAhead,
  beamBright,
  beamCore,
  beamFlicker,
  beamLoops,
  beamTails,
} from "./styles";

type Look = Required<Pick<BeamLinesProps, "style" | "width" | "color" | "lineColor" | "speed">>;

/** A line where it is drawn on the page: its path, its length in px and its arcs' paths. */
interface Drawn {
  path: string;
  length: number;
  arcs: string[];
}

export const createFrame = elementsFrame<Look, Drawn[]>({
  colors: (look) => [tokenColor(look.color), tokenColor(look.lineColor)],
  // One light's trip. The arcs' flicker may stop part way round; the clip blends that.
  period: (look, { loop }) =>
    look.style === "arcs" ? loop / beamFlicker(look.speed) : (loop * beamLoops) / look.speed,
  read: (host) =>
    [...host.querySelectorAll<SVGPathElement>("[data-beam]")].map((line) => ({
      path: line.getAttribute("d") ?? "",
      length: line.getTotalLength(),
      arcs: [...(line.parentElement?.querySelectorAll("g > path:first-child") ?? [])]
        .filter((arc) => arc !== line)
        .map((arc) => arc.getAttribute("d") ?? ""),
    })),
  paint(pen, { time, still, loop, ease, own, box }, { settings: look, palette, width, height }) {
    const [color = palette.text, line = palette.text] = palette.colors;
    const bright = mixRgb(color, palette.text, beamBright / 100);
    const { style, width: thick } = look;
    // The lines keep their places around the middle when the picture is wider or taller.
    pen.translate((width - box.width) / 2, (height - box.height) / 2);
    pen.lineJoin = "round";
    const stroke = (path: Path2D, wide: number, shade: string) => {
      pen.lineWidth = wide;
      pen.strokeStyle = shade;
      pen.stroke(path);
    };
    for (const [index, { path, length, arcs }] of (own ?? []).entries()) {
      const way = new Path2D(path);
      stroke(way, 1, ink(line));
      if (style === "arcs") {
        const flicker = loop / beamFlicker(look.speed);
        const form = still
          ? 0
          : arcs.findIndex(
              (_, i) => phase(time, flicker, -flicker * ((beamAhead(index) + i / 4) % 1)) < 0.25,
            );
        const arc = new Path2D(arcs[Math.max(0, form)]);
        for (const [wide, opacity] of beamCore.arcs) stroke(arc, wide * thick, ink(color, opacity));
        continue;
      }
      if (style === "laser") {
        for (const [wide, opacity] of beamCore.laser)
          stroke(way, wide * thick, ink(color, opacity));
      }
      const every = (loop * beamLoops) / look.speed;
      const trip = phase(time, every, -every * beamAhead(index)) / 0.62;
      const head = still ? 0.6 : ease(Math.min(1, trip)) * 1.34;
      for (const [tail, wide, opacity] of beamTails[style]) {
        pen.setLineDash([tail * length, 4 * length]);
        pen.lineDashOffset = (tail - head) * length;
        stroke(way, wide * thick, ink(style === "laser" ? bright : color, opacity));
      }
      pen.setLineDash([]);
    }
  },
});
