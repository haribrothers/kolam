// Seeded avatar art for people without a photo. The same seed always gives the same art: the
// hash (FNV-1a), the motifs and their order are fixed, and snapshot tests hold them still.

export type AvatarArtStyle = "kolam" | "geometric";
export type AvatarStyle = AvatarArtStyle | "initials";
export type AvatarShape = "circle" | "square";

/** One element of the art, drawn in the line colour on a 64 × 64 grid. */
export interface ArtNode {
  readonly tag: "circle" | "ellipse" | "path" | "rect";
  readonly attrs: Readonly<Record<string, string | number>>;
  /** A pulli dot: filled with the line colour instead of stroked. */
  readonly dot?: boolean;
}

export interface AvatarArt {
  /** Which of the five chart colours fills it, 0 to 4. */
  readonly fillIndex: number;
  readonly nodes: readonly ArtNode[];
}

/** The theme's chart palette, which the fill comes from. */
export const chartColors = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const;

/** The initials tints, as in the Avatar component. */
export const avatarTints = ["var(--avatar-1)", "var(--avatar-2)", "var(--avatar-3)"] as const;

/** The width of the art's lines on the 64-unit grid. */
export const artStrokeWidth = 2.5;

/** The art's lines are white on every fill. */
export const artLineColor = "#fff";

/** 32-bit FNV-1a of the text's UTF-8 bytes. */
export function fnv1a(text: string): number {
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(text)) {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/** "Meera Iyer" → "MI"; "meera" → "M". */
export function initialsOf(name: string | undefined): string {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  const first = Array.from(words[0] ?? "")[0] ?? "";
  const last = words.length > 1 ? (Array.from(words[words.length - 1] ?? "")[0] ?? "") : "";
  return (first + last).toUpperCase();
}

/** Which of the three initials tints a name gets; the same as the Avatar component's. */
export function tintIndex(text: string): 0 | 1 | 2 {
  let hash = 0;
  for (const char of text.trim().toLowerCase()) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  }
  return (hash % 3) as 0 | 1 | 2;
}

const c = 32;
const dot = (cx: number, cy: number): ArtNode => ({
  tag: "circle",
  attrs: { cx, cy, r: 1.9 },
  dot: true,
});
const path = (d: string, transform?: string): ArtNode => ({
  tag: "path",
  attrs: transform ? { d, transform } : { d },
});
const rotate = (degrees: number) => `rotate(${degrees} ${c} ${c})`;
const cornerDots = (offset: number) => [
  dot(c - offset, c - offset),
  dot(c + offset, c - offset),
  dot(c - offset, c + offset),
  dot(c + offset, c + offset),
];

/** Kolam motifs: loops drawn around pulli dots. Each takes a turn and whether it shows dots. */
const kolamMotifs: ReadonlyArray<(turn: number, dots: boolean) => ArtNode[]> = [
  // Two crossed orbits with a dot in each lobe.
  (turn, dots) => [
    { tag: "ellipse", attrs: { cx: c, cy: c, rx: 19, ry: 9, transform: rotate(45 + turn) } },
    { tag: "ellipse", attrs: { cx: c, cy: c, rx: 19, ry: 9, transform: rotate(-45 + turn) } },
    dot(c, c),
    ...(dots ? cornerDots(9) : []),
  ],
  // A four-petal lotus.
  (turn, dots) => [
    ...[0, 90, 180, 270].map((angle) =>
      path("M32 32C25.5 25 25.5 17 32 13.5C38.5 17 38.5 25 32 32", rotate(angle + turn)),
    ),
    dot(c, c),
    ...(dots ? cornerDots(10) : []),
  ],
  // A loop round two dots, like the sign for infinity.
  (turn) => [
    path(
      "M32 32C27 24 14 23 14 32C14 41 27 40 32 32C37 24 50 23 50 32C50 41 37 40 32 32Z",
      rotate(turn),
    ),
    { tag: "circle", attrs: { cx: 23, cy: c, r: 1.9, transform: rotate(turn) }, dot: true },
    { tag: "circle", attrs: { cx: 41, cy: c, r: 1.9, transform: rotate(turn) }, dot: true },
  ],
  // A four-point star in a ring.
  (turn, dots) => [
    { tag: "circle", attrs: { cx: c, cy: c, r: 18 } },
    path("M32 14Q35 29 50 32Q35 35 32 50Q29 35 14 32Q29 29 32 14Z", rotate(turn)),
    ...(dots ? [dot(c, c)] : []),
  ],
  // Two linked squares.
  (turn, dots) => [
    {
      tag: "rect",
      attrs: { x: 17, y: 17, width: 17, height: 17, rx: 5.5, transform: rotate(turn) },
    },
    {
      tag: "rect",
      attrs: { x: 30, y: 30, width: 17, height: 17, rx: 5.5, transform: rotate(turn) },
    },
    ...(dots ? [dot(25.5, 25.5), dot(38.5, 38.5)] : []),
  ],
  // A figure of eight round two dots.
  (turn) => [
    path(
      "M32 32C23 27 22 14 32 14C42 14 41 27 32 32C23 37 22 50 32 50C42 50 41 37 32 32Z",
      rotate(turn),
    ),
    { tag: "circle", attrs: { cx: c, cy: 22.5, r: 1.9, transform: rotate(turn) }, dot: true },
    { tag: "circle", attrs: { cx: c, cy: 41.5, r: 1.9, transform: rotate(turn) }, dot: true },
  ],
  // A sikku diamond round a ring.
  (_turn, dots) => [
    { tag: "rect", attrs: { x: 19, y: 19, width: 26, height: 26, rx: 8, transform: rotate(45) } },
    { tag: "circle", attrs: { cx: c, cy: c, r: 6.5 } },
    ...(dots ? [dot(c, 18), dot(46, c), dot(c, 46), dot(18, c)] : [dot(c, c)]),
  ],
];

/** Outer shapes of the geometric style. */
const outerShapes: ReadonlyArray<(turn: number) => ArtNode[]> = [
  () => [{ tag: "circle", attrs: { cx: c, cy: c, r: 17 } }],
  (turn) => [
    { tag: "rect", attrs: { x: 17, y: 17, width: 30, height: 30, rx: 4, transform: rotate(turn) } },
  ],
  (turn) => [path("M32 14L50 45H14Z", rotate(turn))],
  (turn) => [path("M32 14L47.6 23V41L32 50L16.4 41V23Z", rotate(turn))],
];

/** Inner marks of the geometric style. */
const innerMarks: ReadonlyArray<(turn: number) => ArtNode[]> = [
  () => [{ tag: "circle", attrs: { cx: c, cy: c, r: 7 } }],
  (turn) => [path("M25 32H39M32 25V39", rotate(turn))],
  (turn) => [
    {
      tag: "rect",
      attrs: { x: 26, y: 26, width: 12, height: 12, rx: 2, transform: rotate(45 + turn) },
    },
  ],
  () => [dot(c, c), dot(c - 8, c), dot(c + 8, c)],
  (turn) => [path("M22 38L32 26L42 38", rotate(turn))],
];

/**
 * The art for a seed: which chart colour fills it and the lines on top. Kolam draws a loop
 * motif round pulli dots; geometric stacks a shape and a mark.
 */
export function avatarArt(seed: string, style: AvatarArtStyle): AvatarArt {
  const hash = fnv1a(seed);
  const fillIndex = hash % chartColors.length;
  const turn = ((hash >>> 8) % 4) * 45;
  if (style === "kolam") {
    const motif = kolamMotifs[(hash >>> 3) % kolamMotifs.length] as (typeof kolamMotifs)[number];
    return { fillIndex, nodes: motif(turn, ((hash >>> 11) & 1) === 1) };
  }
  const outer = outerShapes[(hash >>> 3) % outerShapes.length] as (typeof outerShapes)[number];
  const inner = innerMarks[(hash >>> 13) % innerMarks.length] as (typeof innerMarks)[number];
  return { fillIndex, nodes: [...outer(turn), ...inner(turn)] };
}

export interface GenerateAvatarOptions {
  /** kolam (default), geometric or initials. */
  style?: AvatarStyle;
  /** circle (default) or square, a rounded square. */
  shape?: AvatarShape;
  /** Width and height in px. Default 64. */
  size?: number;
  /** The five fills, chart-1 to chart-5. CSS variables by default; pass colours for a file. */
  colors?: readonly string[];
  /** The colour of the lines. Default white. */
  lineColor?: string;
  /** The three initials tints, avatar-1 to avatar-3. */
  tints?: readonly string[];
  /** The colour of the initials. */
  textColor?: string;
  /** The initials; from the seed when left out. */
  initials?: string;
  /** The font of the initials. */
  fontFamily?: string;
}

const escapeXml = (value: string | number) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const attributes = (attrs: Readonly<Record<string, string | number>>) =>
  Object.entries(attrs)
    .map(([key, value]) => ` ${key}="${escapeXml(value)}"`)
    .join("");

/** The corner radius of the shape on the 64-unit grid. */
export const shapeRadius = (shape: AvatarShape) => (shape === "square" ? 12 : 32);

/**
 * The avatar for a seed as an SVG document: `generateAvatar("Asha Kumar", { style: "kolam" })`.
 * The same seed, style and shape always give the same SVG.
 */
export function generateAvatar(seed: string, options: GenerateAvatarOptions = {}): string {
  const {
    style = "kolam",
    shape = "circle",
    size = 64,
    colors = chartColors,
    lineColor = artLineColor,
    tints = avatarTints,
    textColor = "var(--avatar-foreground)",
    fontFamily = "system-ui, sans-serif",
  } = options;
  const open = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64" fill="none">`;
  const radius = shapeRadius(shape);
  if (style === "initials") {
    const initials = options.initials ?? initialsOf(seed);
    const tint = tints[tintIndex(seed)] ?? tints[0];
    return `${open}<rect width="64" height="64" rx="${radius}" fill="${escapeXml(tint ?? "")}"/><text x="32" y="32" dy="0.35em" text-anchor="middle" font-family="${escapeXml(fontFamily)}" font-size="24" font-weight="500" fill="${escapeXml(textColor)}">${escapeXml(initials)}</text></svg>`;
  }
  const art = avatarArt(seed, style);
  const fill = colors[art.fillIndex] ?? colors[0] ?? "";
  const lines = art.nodes
    .map((node) =>
      node.dot
        ? `<${node.tag}${attributes(node.attrs)} fill="${escapeXml(lineColor)}" stroke="none"/>`
        : `<${node.tag}${attributes(node.attrs)}/>`,
    )
    .join("");
  return `${open}<rect width="64" height="64" rx="${radius}" fill="${escapeXml(fill)}"/><g stroke="${escapeXml(lineColor)}" stroke-width="${artStrokeWidth}" stroke-linecap="round" stroke-linejoin="round">${lines}</g></svg>`;
}
