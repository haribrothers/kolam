// A grid on a flat sheet that can be turned and leaned back in space: where each of its places is
// in the box, and which of its places is under a point of the box.

export type Place = readonly [x: number, y: number];

/** A 3 by 3 matrix, column by column, which also holds the sheet's perspective. */
type Matrix = readonly number[];

const multiply = (a: Matrix, b: Matrix) =>
  Array.from({ length: 9 }, (_, i) =>
    [0, 1, 2].reduce(
      (sum, k) => sum + (a[(i % 3) + k * 3] ?? 0) * (b[Math.floor(i / 3) * 3 + k] ?? 0),
      0,
    ),
  );

const invert = (m: Matrix) => {
  const at = (i: number, j: number) => m[(i % 3) + (j % 3) * 3] ?? 0;
  const cofactor = (i: number, j: number) =>
    at(i + 1, j + 1) * at(i + 2, j + 2) - at(i + 1, j + 2) * at(i + 2, j + 1);
  const whole = [0, 1, 2].reduce((sum, j) => sum + at(0, j) * cofactor(0, j), 0);
  return Array.from({ length: 9 }, (_, i) => cofactor(Math.floor(i / 3), i % 3) / whole);
};

/** Where a matrix takes a place. */
export const apply = (m: Matrix, [x, y]: Place): Place => {
  const [a, b, w] = [0, 1, 2].map((i) => (m[i] ?? 0) * x + (m[i + 3] ?? 0) * y + (m[i + 6] ?? 0));
  return [(a ?? 0) / (w || 1), (b ?? 0) / (w || 1)];
};

/** The sheet at one moment. Places in the box are in box heights, places on the sheet in cells. */
export interface Plane {
  /** From the box to the sheet, and from the sheet to the box. */
  to: number[];
  back: number[];
  /** A cell in px and in box heights. */
  px: number;
  cell: number;
  /** The least and the most place of the sheet that shows. */
  from: Place;
  till: Place;
}

/** How the sheet lies: the box and a cell in px, the angles in degrees, and its shift in box heights. */
export interface PlaneOptions {
  width: number;
  height: number;
  cell: number;
  tiltX: number;
  tiltY: number;
  angle: number;
  shift: Place;
}

export const tiltedPlane = (options: PlaneOptions): Plane => {
  const { width, height, cell: px, shift } = options;
  const cell = px / height;
  const [x = 0, y = 0, z = 0] = [options.tiltX, options.tiltY, options.angle].map(
    (one) => (one * Math.PI) / 180,
  );
  const wide = width / height;
  // It is turned, then leaned back in space a little more than one box height away.
  const turned = [Math.cos(z), Math.sin(z), 0, -Math.sin(z), Math.cos(z), 0, 0, 0, 1];
  const lean = [
    ...[Math.cos(y), 0, -Math.sin(y) * 0.6],
    ...[Math.sin(x) * Math.sin(y), Math.cos(x), Math.sin(x) * Math.cos(y) * -0.6],
    ...[0, 0, 1],
  ];
  const out = [cell, 0, 0, 0, cell, 0, ...shift, 1];
  const back = multiply(
    [1, 0, 0, 0, 1, 0, wide / 2, 0.5, 1],
    multiply(lean, multiply(turned, out)),
  );
  const to = invert(back);
  const corners = [0, wide].flatMap((a) => [0, 1].map((b) => apply(to, [a, b])));
  const edge = (of: (...all: number[]) => number, i: 0 | 1) => of(...corners.map((one) => one[i]));
  return {
    to,
    back,
    px,
    cell,
    from: [edge(Math.min, 0), edge(Math.min, 1)],
    till: [edge(Math.max, 0), edge(Math.max, 1)],
  };
};
