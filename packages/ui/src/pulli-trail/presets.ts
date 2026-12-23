import type { PulliTrailLook, PulliTrailProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const pulliTrailPresets = {
  "doorstep-kolam": {},
  "kite-string": { style: "thread", size: 3, length: 0.8 },
  "lamp-light": { style: "glow", size: 120, color: "chart-4", color2: "accent" },
  incense: { style: "smoke", size: 70, length: 1.4, color: "foreground", color2: "chart-3" },
  fireflies: { style: "swarm", size: 90, length: 0.8, color: "chart-4", color2: "accent" },
  quicksilver: { style: "blob", size: 64, lag: 0.3 },
  "wet-tiles": { style: "pixel", size: 18, length: 0.8, color: "chart-3", color2: "chart-2" },
  "photo-table": { style: "image", size: 110, length: 0.8 },
  "festival-streamers": { style: "ribbon", size: 16, length: 0.8 },
  "word-of-mouth": { style: "text", size: 26, length: 1, clickBurst: true },
  surveyor: { style: "cross", size: 1, lag: 0.2 },
} as const satisfies Record<NonNullable<PulliTrailProps["preset"]>, Partial<PulliTrailProps>>;

/** The preset made for each style, which the playground picks with it. */
export const pulliTrailHomes: Readonly<
  Record<PulliTrailLook["style"], keyof typeof pulliTrailPresets>
> = {
  pulli: "doorstep-kolam",
  thread: "kite-string",
  glow: "lamp-light",
  smoke: "incense",
  swarm: "fireflies",
  blob: "quicksilver",
  pixel: "wet-tiles",
  image: "photo-table",
  ribbon: "festival-streamers",
  text: "word-of-mouth",
  cross: "surveyor",
};
