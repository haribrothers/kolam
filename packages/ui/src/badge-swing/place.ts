// Where the badge hangs on its stage, in stage heights: the same numbers for the still picture,
// which is plain CSS, and for the moving one.

/** The short side of a badge over its long side. */
export const badgeShape = 0.66;
/** How far above the stage the strap is fixed, so it swings from out of sight. */
export const over = 0.24;

export interface BadgePlace {
  /** The badge's own size. */
  width: number;
  height: number;
  /** How much of the strap shows, and the room its clip takes under it. */
  strap: number;
  clip: number;
  /** From the strap's fixed end to its clip, and from there to the badge's middle. */
  length: number;
  hang: number;
}

/**
 * A badge `size` of the stage high, or wide for a landscape one, under `strapLength` of the room
 * that leaves. It always fits, so no badge hangs out of the bottom of the stage.
 */
export function placeBadge({
  size,
  strapLength,
  orientation,
}: {
  size: number;
  strapLength: number;
  orientation: "portrait" | "landscape";
}): BadgePlace {
  const flat = orientation === "landscape";
  const long = flat ? size * 1.06 : size;
  let height = flat ? long * badgeShape : long;
  const strap = (1 - Math.min(0.9, height)) * (0.3 + 0.52 * strapLength);
  const clip = 0.075;
  // A little air is left under it, for the swing.
  height = Math.min(height, 0.95 - strap - clip);
  const width = flat ? height / badgeShape : height * badgeShape;
  return { width, height, strap, clip, length: over + strap, hang: clip + height / 2 };
}

/** How far the badge's middle is from the stage's, −1 to 1 of half its width. */
export const anchorShift = { start: -0.5, center: 0, end: 0.5 } as const;

/** How much of the front its picture takes: its height, or its width on a landscape badge. */
export const artShare = { portrait: 0.52, landscape: 0.44 } as const;

/**
 * The most a finish may add to a colour over the words, as a share of white. Both the words and
 * what they stand on grow lighter by it, so it is what keeps them at 4.5:1.
 */
export const mostLight = 0.24;
