"use client";

import type { ComponentProps } from "react";
import { DataTableDemo } from "./data-table.demo";

/**
 * The default example already shows one DataTable, so the playground is that instance with
 * exactly the props the docs preview sets.
 */
export function DataTablePlayground(props: ComponentProps<typeof DataTableDemo>) {
  return <DataTableDemo {...props} />;
}
