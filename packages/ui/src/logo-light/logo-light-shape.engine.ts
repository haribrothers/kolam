// A logo as a shape to draw with: its picture, the lines round its edge, and how far every point is
// from that edge. It works from the pixels, so a drawn logo and words in a font come out the same.
import {
  type BackgroundPalette,
  pixelRatio,
  type Rgb,
  readPalette,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { Light, LightStyle } from "./logo-light.engine";
import type { LogoLightLook } from "./styles";

export interface Spot {
  x: number;
  y: number;
}

/** One closed line round the logo's edge, in CSS pixels from its top left corner. */
export interface Edge {
  points: Spot[];
  /** How far each point is along it, and all the way round. */
  along: number[];
  length: number;
}

export interface Shape {
  /** The logo alone, in black, at canvas pixels. */
  picture: HTMLCanvasElement;
  width: number;
  height: number;
  ratio: number;
}

export interface ShapeScene {
  light: Light;
  shape: Shape;
  /** The canvas in CSS pixels: the logo with `spill` px of room on every side. */
  width: number;
  height: number;
  ratio: number;
  spill: number;
  palette: BackgroundPalette;
  color: Rgb;
  color2: Rgb;
}

export interface ShapeDrawing {
  /** How much room it needs round the logo, in px. */
  spill(look: LogoLightLook): number;
  prepare(scene: ShapeScene): void;
  frame(scene: ShapeScene, seconds: number): boolean;
  release?(): void;
}

export type CreateShapeDrawing = (canvas: HTMLCanvasElement) => ShapeDrawing | undefined;

const styled = [
  "fill",
  "fill-opacity",
  "fill-rule",
  "stroke",
  "stroke-opacity",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-dasharray",
  "opacity",
  "display",
  "visibility",
  "transform",
  "transform-origin",
  "font-family",
  "font-size",
  "font-weight",
  "letter-spacing",
  "text-anchor",
];

/** An SVG in the page as a picture, with the look the page's CSS gives it written into it. */
const svgPicture = async (svg: SVGSVGElement, scale: number): Promise<HTMLImageElement> => {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const from = [svg, ...svg.querySelectorAll<SVGElement>("*")];
  const to = [copy, ...copy.querySelectorAll<SVGElement>("*")];
  from.forEach((one, i) => {
    const seen = getComputedStyle(one);
    const own = to[i];
    if (own)
      for (const name of styled) {
        // The page may be hiding the logo while this is drawn.
        if (one === svg && (name === "opacity" || name === "transform")) continue;
        own.style.setProperty(name, seen.getPropertyValue(name));
      }
  });
  const box = svg.getBoundingClientRect();
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", String(box.width * scale));
  copy.setAttribute("height", String(box.height * scale));
  copy.style.width = "";
  copy.style.height = "";
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await image.decode();
  return image;
};

/** The logo in `root` as a shape, or nothing while it has no size. */
export const readShape = async (root: HTMLElement): Promise<Shape | undefined> => {
  const [width, height] = [root.offsetWidth, root.offsetHeight];
  if (!width || !height) return undefined;
  const ratio = Math.min(pixelRatio(), Math.sqrt(2_400_000 / (width * height)));
  const picture = document.createElement("canvas");
  picture.width = Math.max(1, Math.round(width * ratio));
  picture.height = Math.max(1, Math.round(height * ratio));
  const pen = picture.getContext("2d", { willReadFrequently: true });
  if (!pen) return undefined;
  const box = root.getBoundingClientRect();
  // Any scale the page puts on the logo is left out, as the canvas gets it too.
  const zoom = box.width / width || 1;
  const place = (rect: DOMRect) =>
    [
      (rect.left - box.left) / zoom,
      (rect.top - box.top) / zoom,
      rect.width / zoom,
      rect.height / zoom,
    ] as const;
  pen.scale(ratio, ratio);
  const word = root.querySelector<HTMLElement>("[data-part=word]");
  const foot = root.querySelector<HTMLElement>("[data-part=foot]");
  if (word && foot) {
    await document.fonts?.ready;
    const font = getComputedStyle(word);
    pen.font = `${font.fontStyle} ${font.fontWeight} ${font.fontSize} ${font.fontFamily}`;
    if ("letterSpacing" in pen && font.letterSpacing !== "normal")
      pen.letterSpacing = font.letterSpacing;
    pen.direction = font.direction as CanvasDirection;
    pen.textAlign = "start";
    const [left, , wide] = place(word.getBoundingClientRect());
    const [, line] = place(foot.getBoundingClientRect());
    pen.fillText(word.textContent ?? "", font.direction === "rtl" ? left + wide : left, line);
  } else
    for (const svg of root.querySelectorAll<SVGSVGElement>("[data-part=logo] svg")) {
      if (svg.parentElement?.closest("svg")) continue;
      const image = await svgPicture(svg, ratio * zoom);
      pen.drawImage(image, ...place(svg.getBoundingClientRect()));
    }
  // Black all over: only the shape counts.
  pen.globalCompositeOperation = "source-in";
  pen.fillStyle = "black";
  pen.fillRect(0, 0, width, height);
  return { picture, width, height, ratio };
};

/** The lines round everything in a picture, by where its edge crosses between pixels. */
export const edgesOf = ({ picture, ratio }: Shape): Edge[] => {
  const pen = picture.getContext("2d");
  if (!pen) return [];
  const [wide, high] = [picture.width, picture.height];
  const { data } = pen.getImageData(0, 0, wide, high);
  // One px of nothing round it, so every line closes.
  const [cols, rows] = [wide + 2, high + 2];
  const at = (x: number, y: number) =>
    x < 1 || y < 1 || x > wide || y > high ? 0 : (data[((y - 1) * wide + x - 1) * 4 + 3] ?? 0);
  // Each side of a cell has a number: twice its corner's, and one more for the upright ones.
  const next = new Map<number, number>();
  for (let y = 0; y < rows - 1; y++)
    for (let x = 0; x < cols - 1; x++) {
      const kind =
        (at(x, y) > 127 ? 1 : 0) +
        (at(x + 1, y) > 127 ? 2 : 0) +
        (at(x + 1, y + 1) > 127 ? 4 : 0) +
        (at(x, y + 1) > 127 ? 8 : 0);
      if (kind === 0 || kind === 15) continue;
      const corner = 2 * (y * cols + x);
      const [T, R, B, L] = [corner, corner + 3, corner + 2 * cols, corner + 1];
      const ways: Record<number, readonly number[]> = {
        1: [T, L],
        2: [R, T],
        3: [R, L],
        4: [B, R],
        5: [T, L, B, R],
        6: [B, T],
        7: [B, L],
        8: [L, B],
        9: [T, B],
        10: [R, T, L, B],
        11: [R, B],
        12: [L, R],
        13: [T, R],
        14: [L, T],
      };
      const way = ways[kind] ?? [];
      for (let i = 0; i < way.length; i += 2) next.set(way[i] as number, way[i + 1] as number);
    }
  const spotOf = (side: number): Spot => {
    const corner = side >> 1;
    const [x, y] = [corner % cols, Math.floor(corner / cols)];
    const upright = side % 2 === 1;
    const [a, b] = [at(x, y), upright ? at(x, y + 1) : at(x + 1, y)];
    const share = (127.5 - a) / (b - a || 1);
    // Back from pixel middles, and from the px of nothing, to CSS pixels.
    return {
      x: (x - 0.5 + (upright ? 0 : share)) / ratio,
      y: (y - 0.5 + (upright ? share : 0)) / ratio,
    };
  };
  const edges: Edge[] = [];
  while (next.size > 0) {
    const [start] = next.keys();
    const rough: Spot[] = [];
    for (let side = start; side !== undefined; ) {
      const to = next.get(side);
      if (to === undefined) break;
      rough.push(spotOf(side));
      next.delete(side);
      side = to;
    }
    // A point every 2 px or so, each the mean of those round it, which takes the steps out.
    const many = Math.max(6, Math.round(rough.length / Math.max(1, 1.6 * ratio)));
    const span = Math.max(1, Math.round(rough.length / many / 1.5));
    const points = Array.from({ length: many }, (_, i) => {
      const middle = Math.round((i / many) * rough.length);
      let [x, y] = [0, 0];
      for (let k = -span; k <= span; k++) {
        const one = rough[(middle + k + rough.length * 2) % rough.length] as Spot;
        x += one.x;
        y += one.y;
      }
      return { x: x / (2 * span + 1), y: y / (2 * span + 1) };
    });
    const along = [0];
    for (let i = 1; i <= points.length; i++) {
      const [a, b] = [points[i - 1] as Spot, points[i % points.length] as Spot];
      along.push((along[i - 1] ?? 0) + Math.hypot(b.x - a.x, b.y - a.y));
    }
    const length = along.pop() ?? 0;
    // Less than a full stop is a speck of the drawing, not a part of the logo.
    if (length > 8) edges.push({ points, along, length });
  }
  return edges.sort((a, b) => b.length - a.length);
};

/** The place `far` px along an edge, going round as often as it takes, and the way it faces out. */
export const onEdge = ({ points, along, length }: Edge, far: number) => {
  const want = ((far % length) + length) % length;
  let [low, high] = [0, points.length - 1];
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if ((along[middle] ?? 0) <= want) low = middle;
    else high = middle - 1;
  }
  const [a, b] = [points[low] as Spot, points[(low + 1) % points.length] as Spot];
  const step = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const share = Math.min(1, (want - (along[low] ?? 0)) / step);
  return {
    x: a.x + (b.x - a.x) * share,
    y: a.y + (b.y - a.y) * share,
    // The logo is on the right of the way it goes, so out is on the left.
    nx: (b.y - a.y) / step,
    ny: -(b.x - a.x) / step,
  };
};

/** How far every cell is from the nearest one that is 0, a line at a time (exact, in cells). */
const farFrom = (field: Float32Array, cols: number, rows: number) => {
  const most = Math.max(cols, rows);
  const [value, spots, bounds] = [
    new Float32Array(most),
    new Int32Array(most),
    new Float32Array(most + 1),
  ];
  const line = (start: number, step: number, count: number) => {
    for (let i = 0; i < count; i++) value[i] = field[start + i * step] ?? 0;
    let k = 0;
    spots[0] = 0;
    bounds[0] = Number.NEGATIVE_INFINITY;
    bounds[1] = Number.POSITIVE_INFINITY;
    const meet = (i: number, j: number) =>
      ((value[i] ?? 0) + i * i - (value[j] ?? 0) - j * j) / (2 * i - 2 * j);
    for (let i = 1; i < count; i++) {
      let s = meet(i, spots[k] ?? 0);
      while (k > 0 && s <= (bounds[k] ?? 0)) {
        k--;
        s = meet(i, spots[k] ?? 0);
      }
      k++;
      spots[k] = i;
      bounds[k] = s;
      bounds[k + 1] = Number.POSITIVE_INFINITY;
    }
    k = 0;
    for (let i = 0; i < count; i++) {
      while ((bounds[k + 1] ?? 0) < i) k++;
      const spot = spots[k] ?? 0;
      field[start + i * step] = (i - spot) ** 2 + (value[spot] ?? 0);
    }
  };
  for (let x = 0; x < cols; x++) line(x, cols, rows);
  for (let y = 0; y < rows; y++) line(y * cols, 1, cols);
};

const softened = (field: Float32Array, cols: number, rows: number, reach: number) => {
  let from = field;
  // Three plain means in a row are as good as a bell curve.
  for (let pass = 0; pass < 3; pass++)
    for (const [step, other, count, lines] of [
      [1, cols, cols, rows],
      [cols, 1, rows, cols],
    ] as const) {
      const to = new Float32Array(from.length);
      for (let l = 0; l < lines; l++) {
        const start = l * other;
        const read = (i: number) => from[start + Math.min(count - 1, Math.max(0, i)) * step] ?? 0;
        let sum = 0;
        for (let i = -reach; i <= reach; i++) sum += read(i);
        for (let i = 0; i < count; i++) {
          to[start + i * step] = sum / (2 * reach + 1);
          sum += read(i + reach + 1) - read(i - reach);
        }
      }
      from = to;
    }
  return from;
};

/**
 * What a shader needs to know of the shape, four numbers to a cell: how far inside its edge it is
 * in px (below 0 outside), how high it stands when it is rounded like a cushion, 0 to 1, and how
 * near the shape is, softly, for a shadow. `thick` is half the logo's widest part, in px.
 */
export const reliefOf = (shape: Shape, spill: number) => {
  const [width, height] = [shape.width + spill * 2, shape.height + spill * 2];
  const scale = Math.min(1.5, 460 / Math.max(width, height));
  const [cols, rows] = [Math.ceil(width * scale), Math.ceil(height * scale)];
  const small = document.createElement("canvas");
  Object.assign(small, { width: cols, height: rows });
  const pen = small.getContext("2d", { willReadFrequently: true });
  const cells = new Float32Array(cols * rows * 4);
  if (!pen) return { cells, cols, rows, thick: 1 };
  pen.imageSmoothingQuality = "high";
  pen.drawImage(
    shape.picture,
    spill * scale,
    spill * scale,
    shape.width * scale,
    shape.height * scale,
  );
  const { data } = pen.getImageData(0, 0, cols, rows);
  const much = 1e10;
  const [inside, outside] = [new Float32Array(cols * rows), new Float32Array(cols * rows)];
  const cover = new Float32Array(cols * rows);
  for (let i = 0; i < cover.length; i++) {
    const share = (data[i * 4 + 3] ?? 0) / 255;
    cover[i] = share;
    // A cell the edge runs through is a part of a cell away from it.
    outside[i] = share >= 0.99 ? 0 : share <= 0.01 ? much : Math.max(0, 0.5 - share) ** 2;
    inside[i] = share <= 0.01 ? 0 : share >= 0.99 ? much : Math.max(0, share - 0.5) ** 2;
  }
  farFrom(outside, cols, rows);
  farFrom(inside, cols, rows);
  const depth = inside.map((far, i) => (Math.sqrt(far) - Math.sqrt(outside[i] ?? 0)) / scale);
  const thick = Math.max(
    2,
    depth.reduce((most, one) => Math.max(most, one), 0),
  );
  const cushion = softened(
    depth.map((far) => {
      const share = Math.min(1, Math.max(0, far / thick));
      return Math.sqrt(1 - (1 - share) ** 2);
    }),
    cols,
    rows,
    Math.max(1, Math.round(thick * scale * 0.09)),
  );
  const near = softened(cover, cols, rows, Math.max(2, Math.round(7 * scale)));
  for (let i = 0; i < cover.length; i++)
    cells.set([depth[i] ?? 0, cushion[i] ?? 0, near[i] ?? 0, 0], i * 4);
  return { cells, cols, rows, thick };
};

/** Puts a relief in a texture unit, with the shades between its cells filled in. */
export const reliefTexture = (
  gl: WebGL2RenderingContext,
  unit: number,
  { cells, cols, rows }: ReturnType<typeof reliefOf>,
) => {
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, cols, rows, 0, gl.RGBA, gl.FLOAT, cells);
  for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D, name, gl.LINEAR);
  for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
  return texture;
};

/**
 * A style that draws the logo's shape on a canvas over it. `ready` runs once it has drawn, so the
 * plain logo under it can go, and `fail` when it can't.
 */
export const shapeStyle = (
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  create: CreateShapeDrawing,
  { ready, fail }: { ready(): void; fail(): void },
): LightStyle | undefined => {
  const drawing = create(canvas);
  if (!drawing) return undefined;
  let scene: ShapeScene | undefined;
  let light: Light | undefined;
  let reading = 0;
  let stopped = false;
  let wanted = "";

  const settle = () => {
    if (!scene || !light) return;
    const { look } = light;
    const spill = Math.ceil(drawing.spill(look));
    const ratio = pixelRatio();
    const [width, height] = [scene.shape.width + spill * 2, scene.shape.height + spill * 2];
    const palette = readPalette(root, canvas, [tokenColor(look.color), tokenColor(look.color2)]);
    const [color = palette.text, color2 = color] = palette.colors;
    Object.assign(scene, { light, spill, ratio, width, height, palette, color, color2 });
    const [wide, high] = [Math.round(width * ratio), Math.round(height * ratio)];
    if (canvas.width !== wide || canvas.height !== high)
      Object.assign(canvas, { width: wide, height: high });
    Object.assign(canvas.style, {
      left: `${-spill}px`,
      top: `${-spill}px`,
      width: `${width}px`,
      height: `${height}px`,
    });
    drawing.prepare(scene);
  };

  return {
    prepare(next) {
      light = next;
      const size = [next.width, next.height, pixelRatio()].join();
      if (size === wanted) return settle();
      wanted = size;
      const turn = ++reading;
      readShape(root).then(
        (shape) => {
          if (stopped || turn !== reading || !shape) return;
          scene = { ...(scene as ShapeScene), shape };
          settle();
          ready();
        },
        () => {
          if (!stopped) fail();
        },
      );
    },
    frame(_, seconds) {
      return scene ? drawing.frame(scene, seconds) : false;
    },
    release() {
      stopped = true;
      drawing.release?.();
    },
  };
};
