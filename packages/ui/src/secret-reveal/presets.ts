import type { SecretRevealProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const secretRevealPresets = {
  "api-key": {},
  quick: { speed: 240, mask: "*" },
  "slow-reveal": { speed: 1200, mask: "·" },
} as const satisfies Record<NonNullable<SecretRevealProps["preset"]>, Partial<SecretRevealProps>>;
