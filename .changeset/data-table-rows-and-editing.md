---
"kolamui": minor
"@kolamui/registry": minor
---

The `data-table` component pins columns to either side with TanStack's `columnPinning` or a column's `meta.pin`, and `columnMenu` gives each heading a menu with Sort, Pin to left, Pin to right or Unpin, and Hide column. `renderDetail` opens a panel under a row from `expandColumn`, sub-rows from `getSubRows` open from `DataTableRowExpand`, and `DataTableExpandAll` adds Expand all and Collapse all. Rows group by a column with `grouping`, showing a header row with the group's count and its column totals, and `DataTableGroupBy` picks the column. Columns with `meta.editor` (`text`, `number` or `select`) are edited in place when the table has `onCellsSave`: Enter keeps a value, Esc puts the old one back, Tab moves on, and a save bar holds the changes until Save changes or Discard. `TableHead` takes `end` for content after its sort button.
