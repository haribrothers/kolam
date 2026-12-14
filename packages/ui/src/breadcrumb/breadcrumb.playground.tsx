"use client";

import type { ComponentProps } from "react";
import { Breadcrumb } from ".";

const items = [
  { label: "Home", href: "#home" },
  { label: "Docs", href: "#docs" },
  { label: "Components", href: "#components" },
  { label: "Forms", href: "#forms" },
  { label: "Field" },
];

/** The default example's own values, which the playground starts from. */
export const defaults = { maxItems: 5 };

/** One Breadcrumb with exactly the props the docs preview sets. */
export function BreadcrumbPlayground(props: Partial<ComponentProps<typeof Breadcrumb>>) {
  return <Breadcrumb items={items} maxItems={5} {...props} />;
}
