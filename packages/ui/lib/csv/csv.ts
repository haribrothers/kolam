/** One column of a CSV file: its header label and how to read its value from a row. */
export interface CsvColumn<Row> {
  header: string;
  value: (row: Row) => string | number | null | undefined;
}

/** The byte order mark that tells Excel the file is UTF-8, so Indian names and "₹" read right. */
export const BYTE_ORDER_MARK = "﻿";

/** Characters that make a spreadsheet app treat a text cell as a formula. */
const formulaStart = /^[=+\-@\t\r]/;

/** One field: numbers as plain numbers, text guarded against formulas and quoted when it must be. */
export function csvField(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  const text = formulaStart.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * Rows as CSV text: a header line from the column labels, then one line per row, each line ending
 * in CRLF, with the byte order mark first.
 */
export function toCsv<Row>(rows: readonly Row[], columns: readonly CsvColumn<Row>[]): string {
  const lines = [
    columns.map((column) => csvField(column.header)).join(","),
    ...rows.map((row) => columns.map((column) => csvField(column.value(row))).join(",")),
  ];
  return `${BYTE_ORDER_MARK}${lines.join("\r\n")}\r\n`;
}

/** Saves CSV text as a file through the browser's download. */
export function downloadCsv(filename: string, csv: string): void {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
