"use client";

import type { NavigationMenuProps } from ".";
import { NavigationMenuDemo } from "./navigation-menu.demo";

/**
 * The default example already shows one NavigationMenu, so the playground is that instance with exactly
 * the props the docs preview sets.
 */
export function NavigationMenuPlayground(props: Partial<NavigationMenuProps>) {
  return <NavigationMenuDemo {...props} />;
}
