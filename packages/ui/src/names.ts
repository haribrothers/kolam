/** Every component, by registry item name. Server code reads this instead of the demos. */
export const componentNames = ["placeholder", "theme-provider"] as const;
export type ComponentName = (typeof componentNames)[number];
