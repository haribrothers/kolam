// The kolam line art the line-art effects draw, on a 32 × 32 grid. Each pattern is one continuous
// line around its pulli dots, written as a single subpath so a dash shorter than the line (a
// spinner's running segment, a pattern stopped part way) draws in every browser. The registry
// build inlines what an effect uses, so each installed file stays self-contained.

/** The drawing box every kolam pattern is drawn in. */
export const kolamViewBox = "0 0 32 32";

/** The patterns, each its pulli dots (x, y) and the one line drawn around them. */
export const kolamPatterns = {
  // A loop around five dots, then four petals through the middle one.
  lotus: {
    dots: [
      [9, 9],
      [23, 9],
      [16, 16],
      [9, 23],
      [23, 23],
    ],
    line: "M16 3Q29 3 29 16Q29 29 16 29Q3 29 3 16Q3 3 16 3Q16 16 29 16Q16 16 16 29Q16 16 3 16Q16 16 16 3",
  },
  // Two loops crossing around four dots, drawn one after the other from where they cross.
  sikku: {
    dots: [
      [12, 12],
      [20, 12],
      [12, 20],
      [20, 20],
    ],
    line: "M22.44 9.56C25.66 10.73 28 12.88 28 16C28 26 4 26 4 16C4 9.12 15.35 6.97 22.44 9.56C25.03 16.65 22.88 28 16 28C6 28 6 4 16 4C19.12 4 21.27 6.34 22.44 9.56",
  },
  // Two waves crossing between four dots, out along one and back along the other.
  wave: {
    dots: [
      [9, 11],
      [23, 11],
      [9, 21],
      [23, 21],
    ],
    line: "M2 16Q9 2 16 16Q23 30 30 16Q23 2 16 16Q9 30 2 16",
  },
} as const;

/** The name of a kolam pattern: `lotus`, `sikku` or `wave`. */
export type KolamPatternName = keyof typeof kolamPatterns;

/** The lotus's outer loop alone, which the check traces before its tick. */
export const kolamLoop = "M16 3Q29 3 29 16Q29 29 16 29Q3 29 3 16Q3 3 16 3";
