// Named presets: ready-made settings an effect's `preset` prop picks. The registry build inlines
// what an effect uses.

/**
 * An effect's props over its preset's: a prop that is set wins, and one left undefined takes the
 * preset's value. `preset` itself is taken out, so it never reaches the element.
 */
export const withPreset = <P extends { preset?: string }>(
  { preset, ...props }: P,
  presets: Readonly<Record<string, Partial<P>>>,
): Omit<P, "preset"> => ({
  ...(preset === undefined ? undefined : presets[preset]),
  ...(Object.fromEntries(Object.entries(props).filter(([, value]) => value !== undefined)) as Omit<
    P,
    "preset"
  >),
});

/**
 * Parts an effect's settings from the props that belong on its element. Each setting left open
 * takes its default, and each number is kept within its limits: 0 to 1 unless `limits` says.
 */
export const splitLook = <L extends object, P extends object>(
  props: P,
  defaults: L,
  limits: Readonly<Record<string, readonly [number, number]>>,
): { look: L; others: Omit<P, keyof L> } => {
  const look: Record<string, unknown> = { ...(defaults as object) };
  const others: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(props)) {
    if (!(name in defaults)) others[name] = value;
    else if (typeof value === "number") {
      const [least, most] = limits[name] ?? [0, 1];
      look[name] = Math.min(most, Math.max(least, value));
    } else if (value !== undefined) look[name] = value;
  }
  return { look: look as L, others: others as Omit<P, keyof L> };
};
