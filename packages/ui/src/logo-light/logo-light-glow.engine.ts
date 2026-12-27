// A neon tube bent round the logo's edge: a hot core, a coloured glass, and a halo that falls on the
// page. Under the pointer the halo opens and the tube burns brighter. The tubes and halos are drawn
// once and only laid over each other after that, so a frame costs five pictures.
import { clamp, inkOf, mixRgb, type Rgb, smooth } from "../../lib/background/background";
import {
  type CreateShapeDrawing,
  type Edge,
  edgesOf,
  type ShapeScene,
} from "./logo-light-shape.engine";

/** Seconds the tube takes to be drawn, and the halo to come up behind it. */
const drawSeconds = 1.3;
const warmSeconds = 0.9;
/** Far enough to draw a shape out of sight and leave only its shadow. */
const away = 6000;

type Pen = CanvasRenderingContext2D;

export const createGlow: CreateShapeDrawing = (canvas) => {
  const pen = canvas.getContext("2d");
  if (!pen) return undefined;
  let edges: Edge[] = [];
  let paths: Path2D[] = [];
  let read: unknown;
  let layers:
    | { halo: HTMLCanvasElement; tube: HTMLCanvasElement; hot: HTMLCanvasElement }
    | undefined;
  const spare = document.createElement("canvas");
  let hue: { glass: Rgb; core: Rgb; far: Rgb; hot: Rgb } = {
    glass: [0, 0, 0],
    core: [0, 0, 0],
    far: [0, 0, 0],
    hot: [0, 0, 0],
  };

  const layer = ({ width, height, ratio, spill }: ShapeScene, draw: (brush: Pen) => void) => {
    const made = document.createElement("canvas");
    Object.assign(made, { width: Math.round(width * ratio), height: Math.round(height * ratio) });
    const brush = made.getContext("2d");
    if (brush) {
      brush.scale(ratio, ratio);
      brush.translate(spill, spill);
      brush.lineJoin = "round";
      brush.lineCap = "round";
      draw(brush);
    }
    return made;
  };
  const strokeAll = (brush: Pen, wide: number) => {
    brush.lineWidth = wide;
    for (const path of paths) brush.stroke(path);
  };
  /** Only the light a line throws, with no line in it. */
  const cast = (
    brush: Pen,
    scene: ShapeScene,
    color: Rgb,
    blur: number,
    alpha: number,
    wide: number,
  ) => {
    brush.save();
    brush.strokeStyle = inkOf(color);
    brush.shadowColor = inkOf(color, alpha);
    // A shadow is measured in the canvas's own pixels, whatever the scale.
    brush.shadowBlur = blur * scene.ratio;
    brush.shadowOffsetX = away * scene.ratio;
    brush.translate(-away, 0);
    strokeAll(brush, wide);
    brush.restore();
  };

  return {
    spill: ({ strength }) => 34 + 26 * strength,
    prepare(scene) {
      const { shape, palette, light, color, color2 } = scene;
      if (read !== shape.picture) {
        read = shape.picture;
        edges = edgesOf(shape);
        paths = edges.map(({ points }) => {
          const path = new Path2D();
          // The first line to a place only goes there.
          for (const { x, y } of points) path.lineTo(x, y);
          path.closePath();
          return path;
        });
      }
      const { strength } = light.look;
      const { dark } = palette;
      // On a light page the glass is the colour itself and the core is its pale heart.
      hue = {
        glass: color,
        core: mixRgb(color, dark ? palette.text : palette.ground, dark ? 0.82 : 0.5),
        // Two colours of light add up on a dark page. On a pale one they would only go grey.
        far: mixRgb(color, color2, dark ? 0.55 : 0.15),
        hot: mixRgb(color, color2, dark ? 1 : 0.3),
      };
      layers = {
        halo: layer(scene, (brush) => {
          cast(brush, scene, hue.far, 34, (dark ? 0.5 : 0.34) * strength, 7);
          cast(brush, scene, color, 14, (dark ? 0.7 : 0.42) * strength, 4);
          brush.globalAlpha = (dark ? 0.09 : 0.07) * strength;
          const whole = new Path2D();
          for (const path of paths) whole.addPath(path);
          brush.fillStyle = inkOf(color);
          brush.fill(whole, "evenodd");
        }),
        tube: layer(scene, (brush) => {
          cast(brush, scene, color, 3, 0.8, 2.6);
          brush.strokeStyle = inkOf(hue.glass);
          strokeAll(brush, 3);
          brush.strokeStyle = inkOf(hue.core);
          strokeAll(brush, 1.25);
        }),
        hot: layer(scene, (brush) => {
          cast(brush, scene, hue.hot, 48, (dark ? 0.75 : 0.42) * strength, 14);
          cast(brush, scene, color, 20, (dark ? 0.95 : 0.6) * strength, 7);
          cast(brush, scene, color, 6, 0.9 * Math.min(1, strength), 4);
          brush.strokeStyle = inkOf(hue.glass);
          strokeAll(brush, 3.6);
          brush.strokeStyle = inkOf(mixRgb(hue.core, dark ? palette.text : palette.ground, 0.7));
          strokeAll(brush, 2);
        }),
      };
    },
    frame(scene) {
      if (!layers) return false;
      const { light, ratio, spill, palette } = scene;
      const { intro, open, look } = light;
      const over = drawSeconds + warmSeconds;
      if (intro >= over) light.intro = -1;
      const coming = light.intro >= 0;
      const warm = coming ? smooth((intro - drawSeconds * 0.7) / warmSeconds) : 1;
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.globalCompositeOperation = "source-over";
      pen.globalAlpha = 1;
      pen.clearRect(0, 0, canvas.width, canvas.height);
      pen.globalAlpha = warm;
      pen.drawImage(layers.halo, 0, 0);
      if (warm < 1) {
        // The tube is drawn round every edge at once, its light still cold.
        const drawn = smooth(clamp(intro / drawSeconds, 0, 1));
        pen.save();
        pen.scale(ratio, ratio);
        pen.translate(spill, spill);
        pen.lineCap = "round";
        pen.globalAlpha = 1 - warm;
        edges.forEach((edge, i) => {
          pen.setLineDash([edge.length * drawn, edge.length * 1.1]);
          for (const [ink, wide] of [
            [hue.glass, 3],
            [hue.core, 1.25],
          ] as const) {
            pen.strokeStyle = inkOf(ink);
            pen.lineWidth = wide;
            if (paths[i]) pen.stroke(paths[i]);
          }
        });
        pen.restore();
      }
      pen.globalAlpha = warm;
      pen.drawImage(layers.tube, 0, 0);
      if (open > 0) {
        // The hot tube, seen through a soft round window that opens at the pointer.
        if (spare.width !== canvas.width || spare.height !== canvas.height)
          Object.assign(spare, { width: canvas.width, height: canvas.height });
        const brush = spare.getContext("2d");
        if (brush) {
          brush.globalCompositeOperation = "source-over";
          brush.clearRect(0, 0, spare.width, spare.height);
          brush.drawImage(layers.hot, 0, 0);
          brush.globalCompositeOperation = "destination-in";
          const [x, y] = [(light.x + spill) * ratio, (light.y + spill) * ratio];
          const reach = look.radius * (0.5 + 0.7 * open) * ratio;
          const window_ = brush.createRadialGradient(x, y, 0, x, y, reach);
          for (const at of [0, 0.25, 0.5, 0.75, 1])
            window_.addColorStop(at, inkOf(palette.text, 1 - smooth(at)));
          brush.fillStyle = window_;
          brush.fillRect(0, 0, spare.width, spare.height);
          pen.globalAlpha = open * warm;
          pen.drawImage(spare, 0, 0);
        }
      }
      return coming;
    },
  };
};
