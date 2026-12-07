"use client";

import { useState } from "react";
import { SearchIcon } from "../../demo/icons";
import { Button } from "../button";
import { EmptyState } from "../empty-state";
import { Input } from "../input";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from ".";

const customers = [
  { name: "Saffron Cafe", city: "Chennai", orders: 42 },
  { name: "Nila Studios", city: "Bengaluru", orders: 17 },
  { name: "Indigo Prints", city: "Mumbai", orders: 8 },
];

export function TableEmptyStateDemo() {
  const [query, setQuery] = useState("Lotus");
  const rows = customers.filter((customer) =>
    customer.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <div className="flex flex-col gap-3">
      <Input
        aria-label="Search customers"
        type="search"
        placeholder="Search customers"
        start={<SearchIcon />}
        clearable
        className="max-w-xs"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <Table>
        <TableCaption className="sr-only">Customers</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Customer</TableHead>
            <TableHead>City</TableHead>
            <TableHead numeric>Orders</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((customer) => (
            <TableRow key={customer.name}>
              <TableCell>{customer.name}</TableCell>
              <TableCell>{customer.city}</TableCell>
              <TableCell numeric>{customer.orders}</TableCell>
            </TableRow>
          ))}
          {/* With no rows, one cell spans the table: the headings stay, and it says what to do next. */}
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={3}>
                <EmptyState
                  variant="no-results"
                  title="No customers found"
                  description={`Nothing matches "${query}". Check the spelling or clear the search.`}
                  action={
                    <Button variant="outline" onClick={() => setQuery("")}>
                      Clear search
                    </Button>
                  }
                />
              </TableCell>
            </TableRow>
          ) : null}
        </TableBody>
      </Table>
    </div>
  );
}
