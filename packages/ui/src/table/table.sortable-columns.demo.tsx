"use client";

import { useState } from "react";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from ".";

const pages = [
  { path: "/", title: "Home", visitors: 12480, bounce: 38 },
  { path: "/menu", title: "Menu", visitors: 8215, bounce: 24 },
  { path: "/visit", title: "Visit us", visitors: 3962, bounce: 41 },
  { path: "/catering", title: "Catering", visitors: 1730, bounce: 52 },
  { path: "/about", title: "About", visitors: 904, bounce: 63 },
];

type Column = "title" | "visitors" | "bounce";
type Order = "ascending" | "descending";

const count = new Intl.NumberFormat("en-US");

export function TableSortableColumnsDemo() {
  const [sort, setSort] = useState<{ column: Column; order: Order }>({
    column: "visitors",
    order: "descending",
  });
  // The table never reorders rows itself: sort the data, then tell each heading its order.
  const rows = [...pages].sort((a, b) => {
    const result =
      sort.column === "title" ? a.title.localeCompare(b.title) : a[sort.column] - b[sort.column];
    return sort.order === "ascending" ? result : -result;
  });
  const heading = (column: Column) => ({
    sort: sort.column === column ? sort.order : ("none" as const),
    // A new column starts ascending; the same column flips.
    onSort: () =>
      setSort({
        column,
        order: sort.column === column && sort.order === "ascending" ? "descending" : "ascending",
      }),
  });
  return (
    <Table>
      <TableCaption>Pages, last 30 days</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead {...heading("title")}>Page</TableHead>
          <TableHead numeric {...heading("visitors")}>
            Visitors
          </TableHead>
          <TableHead numeric {...heading("bounce")}>
            Bounce rate
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((page) => (
          <TableRow key={page.path}>
            <TableCell>
              <span className="font-medium">{page.title}</span>{" "}
              <span className="text-muted-foreground">{page.path}</span>
            </TableCell>
            <TableCell numeric>{count.format(page.visitors)}</TableCell>
            <TableCell numeric>{page.bounce}%</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
