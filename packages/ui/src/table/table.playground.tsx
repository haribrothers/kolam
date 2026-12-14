"use client";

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

const invoices = [
  { id: "INV-1042", customer: "Saffron Cafe", amount: "$1,240.00" },
  { id: "INV-1041", customer: "Nila Studios", amount: "$860.00" },
  { id: "INV-1040", customer: "Indigo Prints", amount: "$2,115.50" },
];

/** One Table with exactly the props the docs preview sets. */
export function TablePlayground(props: Partial<TableProps>) {
  return (
    <Table {...props}>
      <TableCaption>Invoices</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Invoice</TableHead>
          <TableHead>Customer</TableHead>
          <TableHead className="text-end">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.map((invoice) => (
          <TableRow key={invoice.id}>
            <TableCell>{invoice.id}</TableCell>
            <TableCell>{invoice.customer}</TableCell>
            <TableCell className="text-end tabular-nums">{invoice.amount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
