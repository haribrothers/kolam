"use client";

import { useState } from "react";
import { Checkbox } from "../checkbox";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  type TableProps,
  TableRow,
} from ".";

type Status = "Paid" | "Due soon" | "Overdue";

const invoices: { id: string; customer: string; status: Status; amount: number }[] = [
  { id: "INV-1042", customer: "Saffron Cafe", status: "Paid", amount: 1240 },
  { id: "INV-1041", customer: "Nila Studios", status: "Due soon", amount: 860 },
  { id: "INV-1040", customer: "Indigo Prints", status: "Overdue", amount: 2105.5 },
];

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

function StatusBadge({ status }: { status: Status }) {
  const tone = {
    Paid: "bg-success-subtle text-success-text",
    "Due soon": "bg-warning-subtle text-warning-text",
    Overdue: "bg-danger-subtle text-danger-text",
  }[status];
  return <span className={`rounded-badge px-2 py-0.5 font-medium text-xs ${tone}`}>{status}</span>;
}

function SelectableInvoices(preview: Partial<TableProps>) {
  const [selected, setSelected] = useState<string[]>(["INV-1041"]);
  const [sort, setSort] = useState<"ascending" | "descending">("descending");
  const rows = [...invoices].sort((a, b) =>
    sort === "ascending" ? a.id.localeCompare(b.id) : b.id.localeCompare(a.id),
  );
  const all = selected.length === invoices.length;
  return (
    <Table {...preview}>
      <TableCaption>Invoices</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10">
            <Checkbox
              aria-label="Select all invoices"
              checked={all ? true : selected.length > 0 ? "indeterminate" : false}
              onCheckedChange={(checked) => setSelected(checked ? invoices.map((i) => i.id) : [])}
            />
          </TableHead>
          <TableHead
            sort={sort}
            onSort={() => setSort(sort === "ascending" ? "descending" : "ascending")}
          >
            Invoice
          </TableHead>
          <TableHead>Customer</TableHead>
          <TableHead>Status</TableHead>
          <TableHead numeric>Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((invoice) => {
          const isSelected = selected.includes(invoice.id);
          return (
            <TableRow key={invoice.id} selected={isSelected}>
              <TableCell>
                <Checkbox
                  aria-label={`Select ${invoice.id}`}
                  checked={isSelected}
                  onCheckedChange={(checked) =>
                    setSelected((current) =>
                      checked
                        ? [...current, invoice.id]
                        : current.filter((id) => id !== invoice.id),
                    )
                  }
                />
              </TableCell>
              <TableCell>{invoice.id}</TableCell>
              <TableCell>{invoice.customer}</TableCell>
              <TableCell>
                <StatusBadge status={invoice.status} />
              </TableCell>
              <TableCell numeric>{money.format(invoice.amount)}</TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const customers = [
  "Saffron Cafe",
  "Nila Studios",
  "Indigo Prints",
  "Kaveri Foods",
  "Lotus Labs",
  "Marigold Media",
  "Peacock Tours",
  "Tamarind Tech",
];

export function TableDemo(preview: Partial<TableProps>) {
  return (
    <div className="flex max-w-3xl flex-col gap-10">
      <SelectableInvoices {...preview} />

      <Table density="compact" striped>
        <TableCaption>Invoices, compact</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Invoice</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead numeric>Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {invoices.map((invoice) => (
            <TableRow key={invoice.id}>
              <TableCell>{invoice.id}</TableCell>
              <TableCell>{invoice.customer}</TableCell>
              <TableCell numeric>{money.format(invoice.amount)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={2}>Total</TableCell>
            <TableCell numeric>{money.format(4205.5)}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>

      <Table stickyHeader bordered className="max-h-56 max-w-md">
        <TableCaption className="sr-only">Revenue by month</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Customer</TableHead>
            {months.map((month) => (
              <TableHead key={month} numeric>
                {month}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {customers.map((customer, row) => (
            <TableRow key={customer}>
              <TableHead>{customer}</TableHead>
              {months.map((month, column) => (
                <TableCell key={month} numeric>
                  {money.format(((row + 3) * (column + 5) * 37) % 2400)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Table loading>
        <TableCaption>Loading invoices</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Invoice</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Status</TableHead>
            <TableHead numeric>Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody />
      </Table>
    </div>
  );
}
