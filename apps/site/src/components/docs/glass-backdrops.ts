/**
 * Images drawn in CSS, for showing glass over what an app puts behind it: a dark night scene, a
 * plain light one and a busy block print. They are pictures, so they keep their colours in dark
 * mode; each names the backdrop hint an app would give it.
 */
export interface GlassBackdrop {
  id: "night-bus" | "plain" | "block-print";
  label: string;
  hint: "dark" | "light" | "busy";
  background: string;
  /** A plain picture needs an edge to show where it ends. */
  bordered?: boolean;
}

const mix = (token: string, percent: number, other = "transparent") =>
  `color-mix(in oklab, var(--k-${token}) ${percent}%, ${other})`;

export const glassBackdrops: GlassBackdrop[] = [
  {
    id: "night-bus",
    label: "Night bus",
    hint: "dark",
    background: [
      `radial-gradient(circle at 18% 28%, ${mix("amber-400", 75)} 0 3%, transparent 9%)`,
      `radial-gradient(circle at 72% 18%, ${mix("vermilion-400", 60)} 0 2.5%, transparent 8%)`,
      `radial-gradient(circle at 55% 70%, ${mix("indigo-400", 55)} 0 3%, transparent 10%)`,
      `radial-gradient(circle at 88% 62%, ${mix("turmeric-500", 60)} 0 2%, transparent 7%)`,
      `linear-gradient(160deg, ${mix("indigo-500", 22, "var(--k-stone-960)")}, ${mix("kumkum-700", 28, "var(--k-stone-940)")} 60%, ${mix("indigo-500", 10, "var(--k-stone-980)")})`,
    ].join(", "),
  },
  {
    id: "plain",
    label: "Plain",
    hint: "light",
    background: [
      `radial-gradient(at 15% 20%, ${mix("vermilion-500", 18)} 0, transparent 45%)`,
      `radial-gradient(at 85% 80%, ${mix("teal-500", 18)} 0, transparent 50%)`,
      "var(--k-stone-50)",
    ].join(", "),
    bordered: true,
  },
  {
    id: "block-print",
    label: "Block print",
    hint: "busy",
    background: [
      `radial-gradient(circle at 25% 25%, var(--k-vermilion-700) 0 16%, transparent 17%) 0 0 / 72px 72px`,
      `radial-gradient(circle at 75% 75%, ${mix("blue-700", 80, "var(--k-indigo-500)")} 0 13%, transparent 14%) 0 0 / 72px 72px`,
      `radial-gradient(circle at 75% 25%, var(--k-green-750) 0 6%, transparent 7%) 0 0 / 36px 36px`,
      `repeating-linear-gradient(45deg, ${mix("turmeric-500", 22, "var(--k-stone-0)")} 0 10px, ${mix("turmeric-500", 38, "var(--k-stone-0)")} 10px 20px)`,
    ].join(", "),
  },
];

/**
 * A light page under a glass header: soft colour over the page background, so the header's blur
 * and tint show in either mode.
 */
export const chromeBackdrop = [
  `radial-gradient(at 15% 30%, ${mix("vermilion-200", 70)} 0, transparent 55%)`,
  `radial-gradient(at 85% 20%, ${mix("blue-200", 70)} 0, transparent 55%)`,
  `radial-gradient(at 60% 95%, ${mix("green-400", 35)} 0, transparent 55%)`,
  "var(--background)",
].join(", ");
