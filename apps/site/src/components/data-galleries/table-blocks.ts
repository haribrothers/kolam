"use client";

import type { BlockLoader } from "./lazy-preview";

/**
 * Each table example's block by name: the same file `kolam add` installs, rendered with its sample
 * data. Each one loads on its own, when its card needs it.
 */
export const tableBlocks: Readonly<Record<string, BlockLoader>> = {
  "table-basic": () => import("@internal/ui/blocks/table-basic").then((m) => m.TableBasic),
  "table-sorting": () => import("@internal/ui/blocks/table-sorting").then((m) => m.TableSorting),
  "table-search": () => import("@internal/ui/blocks/table-search").then((m) => m.TableSearch),
  "table-facets": () => import("@internal/ui/blocks/table-facets").then((m) => m.TableFacets),
  "table-row-selection": () =>
    import("@internal/ui/blocks/table-row-selection").then((m) => m.TableRowSelection),
  "table-row-actions": () =>
    import("@internal/ui/blocks/table-row-actions").then((m) => m.TableRowActions),
  "table-export-csv": () =>
    import("@internal/ui/blocks/table-export-csv").then((m) => m.TableExportCsv),
  "table-column-visibility": () =>
    import("@internal/ui/blocks/table-column-visibility").then((m) => m.TableColumnVisibility),
  "table-pinned-columns": () =>
    import("@internal/ui/blocks/table-pinned-columns").then((m) => m.TablePinnedColumns),
  "table-expandable-rows": () =>
    import("@internal/ui/blocks/table-expandable-rows").then((m) => m.TableExpandableRows),
  "table-sub-rows": () => import("@internal/ui/blocks/table-sub-rows").then((m) => m.TableSubRows),
  "table-grouping": () => import("@internal/ui/blocks/table-grouping").then((m) => m.TableGrouping),
  "table-inline-editing": () =>
    import("@internal/ui/blocks/table-inline-editing").then((m) => m.TableInlineEditing),
  "table-states": () => import("@internal/ui/blocks/table-states").then((m) => m.TableStates),
  "table-cards-on-phones": () =>
    import("@internal/ui/blocks/table-cards-on-phones").then((m) => m.TableCardsOnPhones),
  "table-virtual-rows": () =>
    import("@internal/ui/blocks/table-virtual-rows").then((m) => m.TableVirtualRows),
};
