import type { ReactNode } from "react";
import { Checkbox } from "../checkbox";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  type TableProps,
  TableRow,
} from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

const rows = [
  { id: "INV-1042", customer: "Saffron Cafe", status: "Paid", amount: "$1,240.00" },
  { id: "INV-1041", customer: "Nila Studios", status: "Due soon", amount: "$860.00" },
  { id: "INV-1040", customer: "Indigo Prints", status: "Overdue", amount: "$2,105.50" },
];

const tones: Record<string, string> = {
  Paid: "bg-success-subtle text-success-text",
  "Due soon": "bg-warning-subtle text-warning-text",
  Overdue: "bg-danger-subtle text-danger-text",
};

function Invoices({ caption, ...props }: TableProps & { caption: string }) {
  return (
    <Table {...props}>
      <TableCaption className="sr-only">{caption}</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Invoice</TableHead>
          <TableHead>Customer</TableHead>
          <TableHead numeric>Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell>{row.id}</TableCell>
            <TableCell>{row.customer}</TableCell>
            <TableCell numeric>{row.amount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** Every state on the Table sheet: selection, hover and sort, loading, and each variant. */
export function TableStates() {
  return (
    <div className="grid max-w-5xl grid-cols-3 gap-4">
      <div className="col-span-2">
        <Panel label="selection, hover, sort">
          <Table>
            <TableCaption className="sr-only">Invoices</TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox aria-label="Select all invoices" checked="indeterminate" />
                </TableHead>
                <TableHead sort="descending" onSort={() => {}}>
                  Invoice
                </TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Status</TableHead>
                <TableHead numeric>Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, index) => (
                <TableRow
                  key={row.id}
                  selected={index === 1}
                  data-state-hover={index === 2 ? "" : undefined}
                >
                  <TableCell>
                    <Checkbox aria-label={`Select ${row.id}`} checked={index === 1} />
                  </TableCell>
                  <TableCell>{row.id}</TableCell>
                  <TableCell>{row.customer}</TableCell>
                  <TableCell>
                    <span
                      className={`rounded-badge px-2 py-0.5 font-medium text-xs ${tones[row.status]}`}
                    >
                      {row.status}
                    </span>
                  </TableCell>
                  <TableCell numeric>{row.amount}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>
      </div>
      <Panel label="loading">
        <Table loading>
          <TableCaption className="sr-only">Loading invoices</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead numeric>Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody />
        </Table>
      </Panel>
      <Panel label="default">
        <Invoices caption="Default" />
      </Panel>
      <Panel label="striped">
        <Invoices caption="Striped" striped />
      </Panel>
      <Panel label="compact">
        <Invoices caption="Compact" density="compact" />
      </Panel>
      <Panel label="bordered">
        <Invoices caption="Bordered" bordered />
      </Panel>
    </div>
  );
}
