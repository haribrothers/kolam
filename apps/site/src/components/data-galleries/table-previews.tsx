import { TableBasic } from "@internal/ui/blocks/table-basic";
import { TableCardsOnPhones } from "@internal/ui/blocks/table-cards-on-phones";
import { TableColumnVisibility } from "@internal/ui/blocks/table-column-visibility";
import { TableExpandableRows } from "@internal/ui/blocks/table-expandable-rows";
import { TableExportCsv } from "@internal/ui/blocks/table-export-csv";
import { TableFacets } from "@internal/ui/blocks/table-facets";
import { TableGrouping } from "@internal/ui/blocks/table-grouping";
import { TableInlineEditing } from "@internal/ui/blocks/table-inline-editing";
import { TablePinnedColumns } from "@internal/ui/blocks/table-pinned-columns";
import { TableRowActions } from "@internal/ui/blocks/table-row-actions";
import { TableRowSelection } from "@internal/ui/blocks/table-row-selection";
import { TableSearch } from "@internal/ui/blocks/table-search";
import { TableSorting } from "@internal/ui/blocks/table-sorting";
import { TableStates } from "@internal/ui/blocks/table-states";
import { TableSubRows } from "@internal/ui/blocks/table-sub-rows";
import { TableVirtualRows } from "@internal/ui/blocks/table-virtual-rows";
import type { ReactNode } from "react";

/**
 * Each table example's live preview: the same block file `kolam add` installs, rendered with its
 * sample data.
 */
export const tablePreviews: Readonly<Record<string, ReactNode>> = {
  "table-basic": <TableBasic />,
  "table-sorting": <TableSorting />,
  "table-search": <TableSearch />,
  "table-facets": <TableFacets />,
  "table-row-selection": <TableRowSelection />,
  "table-row-actions": <TableRowActions />,
  "table-export-csv": <TableExportCsv />,
  "table-column-visibility": <TableColumnVisibility />,
  "table-pinned-columns": <TablePinnedColumns />,
  "table-expandable-rows": <TableExpandableRows />,
  "table-sub-rows": <TableSubRows />,
  "table-grouping": <TableGrouping />,
  "table-inline-editing": <TableInlineEditing />,
  "table-states": <TableStates />,
  "table-cards-on-phones": <TableCardsOnPhones />,
  "table-virtual-rows": <TableVirtualRows />,
};
