/** The lens as its map needs it, in CSS px. */
export interface LensShape {
  /** Half the lens's width. */
  radius: number;
  zoom: number;
  bend: number;
  softness: number;
  /** The open middle's share of the radius, for a ring; 0 for a solid lens. */
  hole: number;
  glass: boolean;
}

export interface LensMap {
  /** The map as an image, or nothing where it can't be drawn. */
  url: string;
  /** How far past the lens the map reaches, and the shift its strongest colour stands for. */
  pad: number;
  scale: number;
}

const ease = (from: number, to: number, value: number) => {
  const at = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return at * at * (3 - 2 * at);
};

/** How far along the radius a point of the lens looks past itself, in px. */
export function lensShift(
  { radius, zoom, bend, hole, glass }: Omit<LensShape, "softness">,
  at: number,
) {
  if (at >= radius || at <= hole * radius) return 0;
  if (hole > 0) {
    // Across the ring's own thickness, from -1 at its inside to 1 at its outside: it enlarges
    // along the middle of the band and swings the other way at both edges.
    const wide = (radius * (1 - hole)) / 2;
    const across = (at - radius * hole) / wide - 1;
    const middle = across * (1 / zoom - 1) * (1 - across ** 4);
    return wide * (middle + bend * 1.6 * across ** 5);
  }
  const share = at / radius;
  // The middle is flat. Toward the rim the lens looks further and further out, until its edge
  // nearly meets the picture round it; glass is thicker, so it starts sooner and goes past that.
  const rim = ease(glass ? 0.42 : 0.64, 1, share) ** 1.6;
  const most = Math.min((zoom - 1) * (glass ? 1.25 : 0.8), 1.1);
  return radius * bend * most * rim;
}

/**
 * Draws which way each point of the lens looks: red holds the sideways shift, green the one up and
 * down, and half of each is no shift. Blue is how soft that point is.
 */
export function drawLensMap(shape: LensShape): LensMap {
  const { radius, softness, hole } = shape;
  let most = 1;
  for (let at = 0; at < radius; at++) most = Math.max(most, Math.abs(lensShift(shape, at)));
  const pad = Math.ceil(most);
  const side = Math.round((radius + pad) * 2);
  const canvas = document.createElement("canvas");
  canvas.width = side;
  canvas.height = side;
  const context = canvas.getContext?.("2d");
  if (!context) return { url: "", pad, scale: 0 };
  const image = context.createImageData(side, side);
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const [dx, dy] = [x + 0.5 - side / 2, y + 0.5 - side / 2];
      const at = Math.hypot(dx, dy) || 1;
      const shift = lensShift(shape, at) / most;
      const edge = hole > 0 ? Math.min(radius - at, at - radius * hole) : radius - at;
      const soft =
        softness > 0 ? 1 - ease(0, radius * softness * (hole > 0 ? 0.35 : 0.9), edge) : 0;
      const index = (y * side + x) * 4;
      image.data[index] = 127.5 + (dx / at) * shift * 127.5;
      image.data[index + 1] = 127.5 + (dy / at) * shift * 127.5;
      image.data[index + 2] = soft * 255;
      image.data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return { url: canvas.toDataURL(), pad, scale: most * 2 };
}
