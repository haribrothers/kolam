// Places held by springs, for a background whose lines, dots or cells are pushed about and wobble
// back. It always moves on in steps of the same length, so it does the same at any frame rate.

/** Seconds in one step. */
export const springStep = 1 / 120;

/** How hard a spring pulls back, and how quickly it loses its speed. */
export interface Spring {
  pull: number;
  drag: number;
}

/** A spring that is at rest again after about `returnTime` seconds. `bounce`, 0 to 1, is how much it wobbles on the way. */
export const springOf = (returnTime: number, bounce: number): Spring => {
  const drag = 4 / Math.max(0.15, returnTime);
  return { drag, pull: drag * drag * (1 + (bounce * 5) ** 2) };
};

/** Speed, one step later. `off` is how far from its place it is. */
export const springSpeed = (speed: number, off: number, { pull, drag }: Spring): number =>
  (speed - pull * off * springStep) * Math.exp(-2 * drag * springStep);

/**
 * Turns the time between frames into whole steps and keeps what is left over for the next frame.
 * `step` hears how far through the frame it is, 0 to 1, to find where a moving pointer was then.
 */
export const springClock = () => {
  let left = 0;
  return (seconds: number, step: (share: number) => void): void => {
    left += Math.min(seconds, 0.1);
    const count = Math.floor(left / springStep + 1e-6);
    left -= count * springStep;
    for (let i = 1; i <= count; i++) step(i / count);
  };
};

/** Rows of places, each held by a spring and pulling on the four beside it. */
export interface SpringNet {
  columns: number;
  rows: number;
  /** How far each is from its place, across and down, one place after another. */
  moved: Float32Array;
  speed: Float32Array;
  /** One step on. `tension`, 0 to 1, is how strongly the places pull on each other. */
  step(spring: Spring, tension: number): void;
}

export const springNet = (columns: number, rows: number): SpringNet => {
  const moved = new Float32Array(columns * rows * 2);
  const speed = new Float32Array(columns * rows * 2);
  const size = moved.length;
  const down = columns * 2;
  return {
    columns,
    rows,
    moved,
    speed,
    step({ pull, drag }, tension) {
      // Well under what would make steps of this length overshoot further each time.
      const share = tension * 1600 * springStep;
      const back = pull * springStep;
      const keep = Math.exp(-2 * drag * springStep);
      for (let i = 0; i < size; i++) {
        const own = moved[i] ?? 0;
        const column = (i >> 1) % columns;
        // A place at the rim has itself for the neighbour it lacks, so the rim is free.
        const around =
          (column > 0 ? (moved[i - 2] ?? 0) : own) +
          (column < columns - 1 ? (moved[i + 2] ?? 0) : own) +
          (i >= down ? (moved[i - down] ?? 0) : own) +
          (i < size - down ? (moved[i + down] ?? 0) : own);
        speed[i] = ((speed[i] ?? 0) + (around - 4 * own) * share - own * back) * keep;
      }
      for (let i = 0; i < size; i++) moved[i] = (moved[i] ?? 0) + (speed[i] ?? 0) * springStep;
    },
  };
};

/**
 * A texture of numbers for a shader to read: two to a pixel are smooth between pixels, and four are
 * read one pixel at a time with `texelFetch`.
 */
export const numberSheet = (gl: WebGL2RenderingContext) => {
  const texture = gl.createTexture();
  return {
    texture,
    put(numbers: Float32Array, columns: number, rows: number) {
      const pairs = numbers.length === columns * rows * 2;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      const [kind, order] = pairs ? [gl.RG16F, gl.RG] : [gl.RGBA32F, gl.RGBA];
      gl.texImage2D(gl.TEXTURE_2D, 0, kind, columns, rows, 0, order, gl.FLOAT, numbers);
      const filter = pairs ? gl.LINEAR : gl.NEAREST;
      for (const [name, value] of [
        [gl.TEXTURE_MIN_FILTER, filter],
        [gl.TEXTURE_MAG_FILTER, filter],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ] as const)
        gl.texParameteri(gl.TEXTURE_2D, name, value);
    },
    release: () => gl.deleteTexture(texture),
  };
};

/** Pieces in one row of the texture that tells the shader about them. */
const sheetRow = 256;

/**
 * Draws many small pieces at once: 8 numbers for each, which the vertex shader reads as two pixels.
 * Each is two triangles, so six of `gl_VertexID`. All are one run of triangles and not copies of one
 * piece: without a graphics card each copy costs as much to start as a drawing of its own.
 */
export const markSheet = (gl: WebGL2RenderingContext) => {
  const sheet = numberSheet(gl);
  let numbers = new Float32Array(0);
  return {
    /** Makes room for so many pieces. */
    room(count: number) {
      const size = Math.ceil(count / sheetRow) * sheetRow * 8;
      if (numbers.length !== size) numbers = new Float32Array(size);
    },
    /** Sets a piece's numbers one by one, as a list for each of thousands of pieces would cost more than the rest of a frame. */
    put(
      piece: number,
      a: number,
      b: number,
      c: number,
      d: number,
      e: number,
      f: number,
      g: number,
      h: number,
    ) {
      const at = piece * 8;
      numbers[at] = a;
      numbers[at + 1] = b;
      numbers[at + 2] = c;
      numbers[at + 3] = d;
      numbers[at + 4] = e;
      numbers[at + 5] = f;
      numbers[at + 6] = g;
      numbers[at + 7] = h;
    },
    draw(count: number) {
      sheet.put(numbers, sheetRow * 2, numbers.length / sheetRow / 8);
      // Pieces that overlap keep the brighter of the two, so a line they share stays even.
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.MAX);
      gl.drawArrays(gl.TRIANGLES, 0, count * 6);
      gl.blendEquation(gl.FUNC_ADD);
    },
    release: sheet.release,
  };
};
