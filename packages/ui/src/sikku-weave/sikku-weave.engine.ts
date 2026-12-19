// Draws the sikku weave on a 2D canvas: fits the dot grid to the box, turns each design into
// smooth curves, and runs the drawing, the trail and the weaving over time.
import {
  type BackgroundScene,
  canvasPainter,
  inkOf,
  mixRgb,
  type PainterMoment,
  type Rgb,
  smooth,
} from "../../lib/background/background";
import {
  designMirrors,
  diamondLattice,
  drawLoops,
  drawStretch,
  type KolamLayout,
  type KolamLoop,
  kolamRandom,
  layLattice,
  squareLattice,
  weaveMirrors,
} from "../../lib/kolam-lines/kolam-lines";
import { tokenColor } from "../../system/color";
import type { SikkuWeaveLook } from "./styles";

/** Seconds a design takes to draw, to fade before the next, and to weave over, at speed 1. */
const drawSeconds = 8;
const fadeSeconds = 1.8;
const weaveSeconds = 2.2;
/** Seconds a design takes to clear when a click starts a new one. */
const clearSeconds = 1;
/** Clicks closer together than this start nothing, so the line never flickers. */
const clickGapSeconds = 1.2;
/** One slow breath, in seconds, and how far it brightens and dims. */
const breathSeconds = 9;
const breathDepth = 0.22;
/** How quickly a dot's glow follows the pointer. */
const glowSeconds = 0.35;
/** Shades between the two colours a line runs through, and pieces of its tail. */
const shades = 12;
const tailSteps = 16;
/** The drawing's opacity at strength 1, and the line's share of it under a trail. */
const full = 0.9;
const underTrail = 0.42;

interface Moment extends PainterMoment {
  phase: "drawing" | "holding" | "fading";
  /** Seconds in this phase. */
  age: number;
  /** Which design it is on, and how many times that has been rewoven. */
  generation: number;
  weaves: number;
  /** Seconds into the newest weave, or -1 when none is under way. */
  weaving: number;
  /** Where a click started the drawing, as shares of the box. */
  from: [number, number] | null;
  clicked: number;
}

/** A design's loops, with the shade of each of their pieces. */
interface Line {
  mirrors: Uint8Array;
  loops: (KolamLoop & { shade: Uint8Array })[];
}

/** What the box and the settings come to: the grid, the newest design and the one before it. */
interface Drawing {
  key: string;
  layout: KolamLayout;
  spacing: number;
  line: Line;
  before?: Line;
  /** How many times the line has been rewoven. */
  weaves: number;
  /** The pieces the newest weave changed. */
  changed: Set<number>;
  random: () => number;
}

const layOut = (
  { columns, rows, grid, symmetry }: SikkuWeaveLook,
  width: number,
  height: number,
) => {
  if (grid === "diamond") {
    // The dots stay a step in from the edges, so the line's outer turns stay inside the box.
    const unit = Math.min(width / (columns + 1), height / (rows + 1));
    const reach = (size: number) => Math.max(1, Math.floor(size / 2 / unit - 1.05));
    const lattice = diamondLattice(reach(width), reach(height));
    return {
      layout: layLattice(lattice, symmetry, unit, width / 2, height / 2),
      spacing: unit * Math.SQRT2,
    };
  }
  // The tighter count sets the spacing, and the other way gets as many dots as fit.
  const unit = Math.min(width / (columns + 0.5), height / (rows + 0.5));
  const lattice = squareLattice(
    Math.max(columns, Math.floor(width / unit - 0.5)),
    Math.max(rows, Math.floor(height / unit - 0.5)),
  );
  return { layout: layLattice(lattice, symmetry, unit, width / 2, height / 2), spacing: unit };
};

/**
 * Gives each piece of line its shade. With a colour per loop, loops take the two in turn; otherwise
 * a line shades from the first to the second and back along its length. `kept` holds the shades
 * before a weave, so a loop keeps the colour most of it had.
 */
const shade = (loops: KolamLoop[], perLoop: boolean, kept?: Map<number, number>): Line["loops"] =>
  loops.map((loop, index) => {
    let second = index % 2 === 1;
    if (perLoop && kept) {
      const had = [...loop.pieces].flatMap((piece) => kept.get(piece) ?? []);
      if (had.length > 0) second = had.filter(Boolean).length * 2 > had.length;
    }
    const tone = Uint8Array.from(loop.pieces, (_, i) => {
      if (perLoop) return second ? shades - 1 : 0;
      const middle = ((loop.at[i] ?? 0) + (loop.at[i + 1] ?? 0)) / 2 - loop.start;
      const turn = (middle / (loop.total || 1)) * Math.PI * 2;
      return Math.round(((1 - Math.cos(turn)) / 2) * (shades - 1));
    });
    return { ...loop, shade: tone };
  });

/** Draws the sikku weave. */
export const createSikkuWeave = (canvas: HTMLCanvasElement) => {
  // The line is drawn solid on a sheet of its own, then laid down at its opacity, so it is no
  // darker where it crosses itself.
  const sheet = document.createElement("canvas");
  const ink = sheet.getContext("2d");
  if (!ink) return undefined;
  let drawing: Drawing | undefined;
  let shape = "";
  /** The design a click is clearing away. */
  let leaving: Line | undefined;
  let glows = new Float64Array(0);
  let inked = "";

  const drawTime = (look: SikkuWeaveLook) => Math.min(14, drawSeconds / look.speed);

  /** Weaves the line once: a few mirrors flip, and the pieces they touch change over. */
  const weave = (now: Drawing, look: SikkuWeaveLook) => {
    const { layout, line, random } = now;
    const mirrors = weaveMirrors(layout.lattice, layout.groups, line.mirrors, look.loops, random);
    now.changed = new Set();
    now.before = line;
    now.weaves++;
    if (!mirrors) return;
    const kept = new Map<number, number>();
    for (const loop of line.loops)
      loop.pieces.forEach((piece, i) => void kept.set(piece, loop.shade[i] ?? 0));
    const loops = drawLoops(layout, mirrors, look.curve, random);
    // Each loop's shading starts near where it was, so most of the line keeps its colour.
    for (const loop of loops) {
      for (const old of line.loops) {
        const index = old.pieces.indexOf(loop.pieces[0] ?? 0);
        if (index >= 0) loop.start = old.start - (old.at[index] ?? 0);
      }
    }
    now.line = { mirrors, loops: shade(loops, look.loopColors, kept) };
    mirrors.forEach((mirror, side) => {
      if (mirror === line.mirrors[side]) return;
      for (let port = 0; port < 4; port++) {
        const end = layout.lattice.ports[side * 4 + port] ?? -1;
        if (end >= 0) now.changed.add(end >> 1);
      }
    });
    for (const loop of now.line.loops)
      loop.pieces.forEach((piece, i) => {
        if (kept.get(piece) !== loop.shade[i]) now.changed.add(piece);
      });
  };

  /** The design the moment is on, made again when the box, the settings or the moment change. */
  const ready = (scene: BackgroundScene<SikkuWeaveLook>, moment: Moment): Drawing => {
    const { settings: look, width, height } = scene;
    const { columns, rows, grid, symmetry, loops, curve, loopColors } = look;
    const { generation, weaves, from } = moment;
    const seed = look.seed + generation * 7919;
    const key = JSON.stringify([
      width,
      height,
      columns,
      rows,
      grid,
      symmetry,
      loops,
      curve,
      loopColors,
      seed,
      from,
    ]);
    if (drawing?.key === key && drawing.weaves <= weaves) {
      while (drawing.weaves < weaves) weave(drawing, look);
      return drawing;
    }
    const { layout, spacing } = layOut(look, width, height);
    const mirrors = designMirrors(layout.lattice, layout.groups, loops, seed);
    const drawn = drawLoops(layout, mirrors, curve, kolamRandom(seed + 1));
    if (from) {
      const [x, y] = [from[0] * width, from[1] * height];
      for (const loop of drawn) {
        let nearest = Number.POSITIVE_INFINITY;
        loop.pieces.forEach((_, i) => {
          const away = Math.hypot((loop.curves[i * 8] ?? 0) - x, (loop.curves[i * 8 + 1] ?? 0) - y);
          if (away < nearest) [nearest, loop.start] = [away, loop.at[i] ?? 0];
        });
      }
    }
    const line = { mirrors, loops: shade(drawn, loopColors) };
    drawing = {
      key,
      layout,
      spacing,
      line,
      weaves: 0,
      changed: new Set(),
      random: kolamRandom(seed + 2),
    };
    for (let i = 0; i < weaves; i++) weave(drawing, look);
    if (glows.length !== layout.dots.length / 2) glows = new Float64Array(layout.dots.length / 2);
    return drawing;
  };

  /** Strokes a design on the sheet, each shade in its own colour. */
  const stroke = (
    { settings: look, palette }: BackgroundScene<SikkuWeaveLook>,
    { loops }: Line,
    {
      share = 1,
      both = false,
      alpha = 1,
      only,
    }: { share?: number; both?: boolean; alpha?: number; only?: (piece: number) => boolean } = {},
  ) => {
    const [first, second] = palette.colors as [Rgb, Rgb];
    const paths: Path2D[] = [];
    for (const loop of loops) {
      const back = share < 1 && both ? (share * loop.total) / 2 : 0;
      const from = share < 1 ? loop.start - back : 0;
      drawStretch(loop, from, from + share * loop.total, (i) => {
        if (only && !only(loop.pieces[i] ?? -1)) return undefined;
        const tone = loop.shade[i] ?? 0;
        paths[tone] ??= new Path2D();
        return paths[tone];
      });
    }
    paths.forEach((path, tone) => {
      ink.strokeStyle = inkOf(mixRgb(first, second, tone / (shades - 1)));
      // A thick line keeps a soft edge, like flour: a full core inside a half-strength rim.
      const soft = look.lineWidth >= 3 && alpha === 1;
      ink.globalAlpha = soft ? 0.5 : alpha;
      ink.lineWidth = look.lineWidth;
      ink.stroke(path);
      if (!soft) return;
      ink.globalAlpha = 1;
      ink.lineWidth = look.lineWidth * 0.55;
      ink.stroke(path);
    });
  };

  const clean = ({ width, height, ratio }: BackgroundScene<SikkuWeaveLook>) => {
    const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
    if (sheet.width !== w || sheet.height !== h) Object.assign(sheet, { width: w, height: h });
    ink.setTransform(1, 0, 0, 1, 0, 0);
    ink.clearRect(0, 0, w, h);
    ink.setTransform(ratio, 0, 0, ratio, 0, 0);
    ink.lineCap = "round";
    ink.lineJoin = "round";
  };

  /** A bright head in the second colour runs along each loop with a tail that fades behind it. */
  const trail = (
    pen: CanvasRenderingContext2D,
    { settings: look, palette }: BackgroundScene<SikkuWeaveLook>,
    { line, spacing }: Drawing,
    time: number,
    strength: number,
  ) => {
    const stretch = (loop: KolamLoop, from: number, to: number, alpha: number, width: number) => {
      pen.beginPath();
      drawStretch(loop, from, to, () => pen);
      pen.globalAlpha = Math.min(1, strength) * alpha;
      pen.lineWidth = look.lineWidth * width;
      pen.stroke();
    };
    pen.strokeStyle = inkOf(palette.colors[1] as Rgb);
    pen.lineJoin = "round";
    for (const loop of line.loops) {
      // A long loop carries more than one head, so no stretch of it waits long.
      const heads = Math.max(1, Math.round(loop.total / (spacing * 70)));
      const length = Math.min(look.tail * spacing, loop.total / heads / 1.5);
      for (let head = 0; head < heads; head++) {
        const tip = loop.start + time * spacing * 2.4 * look.speed + (head * loop.total) / heads;
        pen.lineCap = "round";
        stretch(loop, tip - length * 0.3, tip, 0.22, 3.2);
        pen.lineCap = "butt";
        for (let i = 0; i < tailSteps; i++) {
          const behind = i / tailSteps;
          const from = tip - length * (behind + 1 / tailSteps);
          stretch(loop, from, tip - length * behind, (1 - behind) ** 1.6, 1.25 - 0.35 * behind);
        }
      }
    }
  };

  const next = (moment: Moment, from: Moment["from"]) => {
    Object.assign(moment, { phase: "drawing", age: 0, weaves: 0, weaving: -1, from });
    moment.generation++;
  };

  return canvasPainter<SikkuWeaveLook, Moment>(canvas, {
    start: () => ({
      time: 0,
      phase: "drawing",
      age: 0,
      generation: 0,
      weaves: 0,
      weaving: -1,
      from: null,
      clicked: -clickGapSeconds,
    }),
    colors: ({ lineColor, lineColor2, dotColor }) =>
      [lineColor, lineColor2, dotColor].map(tokenColor),
    tints: ({ colors: [first, second] }) =>
      first && second ? [0.25, 0.5, 0.75].map((share) => mixRgb(first, second, share)) : [],
    prepare(scene, moment) {
      const { columns, rows, grid, symmetry, loops, seed, drawIn } = scene.settings;
      const now = JSON.stringify([columns, rows, grid, symmetry, loops, seed, drawIn]);
      if (now !== shape) {
        shape = now;
        leaving = undefined;
        Object.assign(moment, {
          phase: drawIn ? "drawing" : "holding",
          age: 0,
          generation: 0,
          weaves: 0,
          weaving: -1,
          from: null,
        });
      }
      inked = "";
      ready(scene, moment);
    },
    advance(seconds, scene, moment) {
      const { settings: look, pointer } = scene;
      const { mode, speed, hold } = look;
      moment.age += seconds;
      if (moment.phase === "drawing" && moment.age >= drawTime(look))
        Object.assign(moment, { phase: "holding", age: 0 });
      if (moment.phase === "holding" && mode === "draw" && moment.age >= hold)
        Object.assign(moment, { phase: "fading", age: 0 });
      if (moment.phase === "fading") {
        if (mode !== "draw") moment.phase = "holding";
        else if (moment.age >= fadeSeconds / speed) next(moment, null);
      }
      if (mode === "weave" && moment.phase === "holding") {
        if (moment.weaving >= 0) {
          moment.weaving += seconds;
          if (moment.weaving >= weaveSeconds / speed)
            Object.assign(moment, { weaving: -1, age: 0 });
        } else if (moment.age >= hold) {
          moment.weaves++;
          moment.weaving = 0;
        }
      } else moment.weaving = -1;
      if (!look.pointerGlow) return;
      const { layout, spacing } = ready(scene, moment);
      const reach = look.pointerRadius * spacing;
      const ease = 1 - Math.exp(-seconds / glowSeconds);
      glows.forEach((glow, i) => {
        const away = pointer.inside
          ? Math.hypot(
              (layout.dots[i * 2] ?? 0) - pointer.x,
              (layout.dots[i * 2 + 1] ?? 0) - pointer.y,
            )
          : reach;
        glows[i] = glow + (Math.max(0, 1 - away / reach) ** 2 - glow) * ease;
      });
    },
    press(x, y, scene, moment) {
      if (!scene.settings.clickRedraw || moment.time - moment.clicked < clickGapSeconds) return;
      leaving = ready(scene, moment).line;
      moment.clicked = moment.time;
      next(moment, [x / scene.width, y / scene.height]);
    },
    paint(pen, scene, time, moment) {
      const { settings: look, still, palette } = scene;
      const now = ready(scene, moment);
      const { layout, line, before, changed } = now;
      const breath =
        look.breathing && !still
          ? 1 + breathDepth * Math.sin((time / breathSeconds) * Math.PI * 2)
          : 1;

      const radius = look.dotSize / 2;
      pen.fillStyle = inkOf(palette.colors[2] as Rgb);
      if (look.dots) {
        pen.globalAlpha = Math.min(1, full * Math.min(1, look.strength + 0.5) * breath);
        pen.beginPath();
        for (let i = 0; i < layout.dots.length; i += 2) {
          const [x, y] = [layout.dots[i] ?? 0, layout.dots[i + 1] ?? 0];
          pen.moveTo(x + radius, y);
          pen.arc(x, y, radius, 0, Math.PI * 2);
        }
        pen.fill();
      }
      if (look.pointerGlow && !still)
        glows.forEach((glow, i) => {
          if (glow < 0.01) return;
          pen.globalAlpha = Math.min(1, glow * full);
          pen.beginPath();
          const [x, y] = [layout.dots[i * 2] ?? 0, layout.dots[i * 2 + 1] ?? 0];
          pen.arc(x, y, radius * (1 + 0.9 * glow) + 0.5, 0, Math.PI * 2);
          pen.fill();
        });

      const drawn = still || moment.phase !== "drawing" ? 1 : smooth(moment.age / drawTime(look));
      const woven = moment.weaving < 0 ? 1 : smooth((moment.weaving * look.speed) / weaveSeconds);
      const faded =
        moment.phase === "fading" ? 1 - smooth((moment.age * look.speed) / fadeSeconds) : 1;
      const trailing = look.mode === "trace" && !still && moment.phase !== "drawing";
      const lay = (alpha: number) => {
        pen.globalAlpha = Math.min(1, full * look.strength * breath) * alpha;
        pen.drawImage(sheet, 0, 0, scene.width, scene.height);
      };
      // While the design holds, the sheet already has it.
      const state = `${now.key} ${moment.weaves} ${drawn} ${still ? 1 : woven}`;
      if (state !== inked) {
        inked = state;
        clean(scene);
        if (woven < 1 && before && !still) {
          // Only the pieces that change cross-fade, so the rest of the line stays steady.
          stroke(scene, line, { only: (piece) => !changed.has(piece) });
          const only = (piece: number) => changed.has(piece);
          stroke(scene, before, { only, alpha: 1 - woven });
          stroke(scene, line, { only, alpha: woven });
        } else stroke(scene, line, { share: drawn, both: moment.from !== null });
      }
      lay((still ? 1 : faded) * (trailing ? underTrail : 1));
      if (trailing) trail(pen, scene, now, time, look.strength * breath);

      const cleared = (moment.time - moment.clicked) / clearSeconds;
      if (cleared >= 1) leaving = undefined;
      if (leaving && !still) {
        clean(scene);
        stroke(scene, leaving);
        lay(1 - smooth(cleared));
        inked = "";
      }
    },
    release() {
      // Gives the sheet's memory back at once.
      sheet.width = 0;
    },
  });
};
