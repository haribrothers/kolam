"use client";

import type { SidebarProps } from ".";
import { SidebarDemo } from "./sidebar.demo";

/**
 * The default example already shows one Sidebar, so the playground is that instance with exactly
 * the props the docs preview sets.
 */
export function SidebarPlayground(props: Partial<SidebarProps>) {
  return <SidebarDemo {...props} />;
}
