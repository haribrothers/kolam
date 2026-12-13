"use client";

import type { CommandPaletteProps } from ".";
import { CommandPaletteDemo } from "./command-palette.demo";

/**
 * The default example already shows one CommandPalette, so the playground is that instance with exactly
 * the props the docs preview sets.
 */
export function CommandPalettePlayground(props: Partial<CommandPaletteProps>) {
  return <CommandPaletteDemo {...props} />;
}
