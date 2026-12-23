// The kolams over the posts, each a pattern of dots. A row is a string with an `o` for each dot;
// the line is drawn from the dots. Add one here and name it in a post's front matter.

export const covers = {
  /** One big diamond of dots between two small ones: the same rules at two sizes. */
  lotus: [
    "        o        ",
    "       ooo       ",
    " o    ooooo    o ",
    "ooo  ooooooo  ooo",
    " o    ooooo    o ",
    "       ooo       ",
    "        o        ",
  ],
  /** The same mat twice, each in its own colour. */
  twins: ["ooooo ooooo", "ooooo ooooo", "ooooo ooooo", "ooooo ooooo"],
  /** Three mats of two, four and six rows. */
  steps: [
    "            ooooo",
    "            ooooo",
    "      ooo   ooooo",
    "      ooo   ooooo",
    "oooo  ooo   ooooo",
    "oooo  ooo   ooooo",
  ],
  /** Braids of different heights, side by side. */
  columns: [
    "            o",
    "        o   o",
    "        o o o",
    "    o   o o o",
    "  o o o o o o",
    "o o o o o o o",
  ],
  /** One long ribbon. */
  ribbon: ["ooooooooooooooooooo", "ooooooooooooooooooo"],
  /** A dot, a flower and a diamond: each made of the one before. */
  growth: [
    "             o  ",
    "      o     ooo ",
    "o    ooo   ooooo",
    "      o     ooo ",
    "             o  ",
  ],
} as const satisfies Record<string, readonly string[]>;

export type CoverName = keyof typeof covers;

export const coverNames = Object.keys(covers) as CoverName[];
