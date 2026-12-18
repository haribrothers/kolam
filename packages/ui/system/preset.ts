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
