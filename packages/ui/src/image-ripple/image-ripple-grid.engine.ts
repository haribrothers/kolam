// The image cut into square blocks. The pointer moves the blocks under it out of line, each one
// whole, so the lines of the picture break into steps; they slide back one after another.
import { ripplePainter } from "./image-ripple.engine";

// uCells holds each block's shift, in blocks. uGrid: a block's size in px, the softness, and how
// much a lifted block is lit on one edge and shaded on the other.
const fragment = `
uniform sampler2D uCells;
uniform vec3 uGrid;
void main() {
  vec2 p = here();
  vec2 g = p / uGrid.x;
  vec2 sharp = texelFetch(uCells, ivec2(g), 0).xy;
  vec2 soft = texture(uCells, g / vec2(textureSize(uCells, 0))).xy;
  vec2 d = mix(sharp, soft, uGrid.y) * uGrid.x;
  // A block at the side of the picture shows the picture's edge rather than a gap.
  d = p - clamp(p - d, vec2(0.5), uBox - 0.5);
  vec4 c = bent(p, d);
  vec2 f = fract(g) * uGrid.x;
  float lift = clamp(length(sharp) * 4.0, 0.0, 1.0) * (1.0 - uGrid.y) * uGrid.z;
  float lit = max(exp(-f.x / 1.2), exp(-f.y / 1.2));
  float shade = max(exp(-(uGrid.x - f.x) / 2.0), exp(-(uGrid.x - f.y) / 2.0));
  c.rgb = c.rgb * (1.0 - 0.4 * shade * lift) + lit * lift * 0.3 * c.a;
  // Every block is drawn, still or not: the real image is hidden while the drawing shows.
  o = c;
}`;

interface Blocks {
  /** Each block's shift, in blocks, two numbers each, and the seconds before it slides back. */
  shift: number[];
  hold: number[];
  across: number;
  down: number;
  last: [number, number] | undefined;
  rings: { x: number; y: number; age: number; strong: boolean }[];
}

/** A share from 0 to 1 that is the same for a block every time. */
const scatter = (index: number, salt: number) => {
  const wave = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return wave - Math.floor(wave);
};

/** The texture of shifts each canvas keeps. */
const kept = new WeakMap<WebGL2RenderingContext, WebGLTexture>();

/** Draws the blocks, or nothing without WebGL2. */
export const createGrid = ripplePainter<Blocks>({
  fragment,
  start: () => ({ shift: [], hold: [], across: 0, down: 0, last: undefined, rings: [] }),
  advance(blocks, { look, x, y, on, seconds, width, height }) {
    const across = Math.round(look.cells);
    const size = width / across;
    const down = Math.ceil(height / size);
    if (blocks.across !== across || blocks.down !== down) {
      // The first time it comes in, its blocks slide into line one after another.
      const first = blocks.across === 0 && look.entrance;
      Object.assign(blocks, { across, down });
      blocks.shift = Array.from({ length: across * down * 2 }, (_, i) =>
        first ? (scatter(i, 3) - 0.5) * 1.2 : 0,
      );
      blocks.hold = Array.from({ length: across * down }, (_, i) =>
        first ? 0.15 + scatter(i, 5) * 0.9 : 0,
      );
    }
    const reach = look.pointerSize * 0.22 * Math.min(width, height) + size;
    const [lx, ly] = blocks.last ?? [x, y];
    blocks.last = on ? [x, y] : undefined;
    for (const ring of blocks.rings) ring.age += seconds;
    blocks.rings = blocks.rings.filter(({ age }) => age < 1.3);
    const settle = Math.exp(-seconds * 9 * look.recovery);
    for (let i = 0; i < across * down; i++) {
      const [cx, cy] = [((i % across) + 0.5) * size, (Math.floor(i / across) + 0.5) * size];
      let [sx = 0, sy = 0] = [blocks.shift[i * 2], blocks.shift[i * 2 + 1]];
      const [dx, dy] = [cx - x, cy - y];
      const far = Math.hypot(dx, dy);
      if (on && far < reach) {
        const near = (1 - far / reach) ** 2 * look.strength;
        if (look.mode === "drag") {
          sx += ((x - lx) / size) * near * 0.9;
          sy += ((y - ly) / size) * near * 0.9;
        } else {
          // Pushed out from the pointer, or turned round it.
          const [ux, uy] = far > 0 ? [dx / far, dy / far] : [0, 0];
          const [tx, ty] = look.mode === "push" ? [ux, uy] : [-uy, ux];
          sx += (tx * near * 0.7 - sx) * Math.min(1, seconds * 14);
          sy += (ty * near * 0.7 - sy) * Math.min(1, seconds * 14);
        }
        const most = 0.9 * look.strength + 0.1;
        const length = Math.hypot(sx, sy);
        if (length > most) [sx, sy] = [(sx / length) * most, (sy / length) * most];
        blocks.hold[i] = (0.06 + scatter(i, 1) * 0.45) / look.recovery;
      }
      for (const ring of blocks.rings) {
        const front = ring.age * 520;
        const off = Math.abs(far - front);
        if (off < size * 0.8 && ring.age < 1.1) {
          const kick = (1 - ring.age / 1.1) * (ring.strong ? 0.8 : 0.5) * look.strength;
          const [ux, uy] = far > 0 ? [dx / far, dy / far] : [0, 0];
          sx = ux * kick * (1 - off / (size * 0.8));
          sy = uy * kick * (1 - off / (size * 0.8));
          blocks.hold[i] = 0.12 + scatter(i, 2) * 0.25;
        }
      }
      blocks.hold[i] = (blocks.hold[i] ?? 0) - seconds;
      if ((blocks.hold[i] ?? 0) < 0) [sx, sy] = [sx * settle, sy * settle];
      if (Math.abs(sx) + Math.abs(sy) < 0.002) [sx, sy] = [0, 0];
      blocks.shift[i * 2] = sx;
      blocks.shift[i * 2 + 1] = sy;
    }
  },
  press(blocks, { x, y }, strong) {
    blocks.rings = [...blocks.rings, { x, y, age: 0, strong }].slice(-3);
  },
  values(blocks, { look, width }, gl) {
    const numbers = kept.get(gl) ?? gl.createTexture();
    kept.set(gl, numbers);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, numbers);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    const { across, down } = blocks;
    const data = new Float32Array(blocks.shift);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, across, down, 0, gl.RG, gl.FLOAT, data);
    return { uCells: 1, uGrid: [width / Math.max(1, across), look.softness, 1] };
  },
  busy: (blocks) => blocks.rings.length > 0 || blocks.shift.some((one) => one !== 0),
});
