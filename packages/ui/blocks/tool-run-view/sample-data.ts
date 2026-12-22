// Sample content for a fictional product. Replace it with your own, or pass your own as props.
import type { Run } from "./run-types";

// The new files as diffs: every line is an added one.
const page = `+import { DataTable } from "@/components/ui/data-table";
+import { type CustomerQuery, getCustomers } from "@/lib/api";
+import { columns } from "./columns";
+
+export const metadata = {
+  title: "Customers",
+  description: "Everyone with a plan.",
+};
+
+const filters = [
+  {
+    id: "status",
+    label: "Status",
+    options: [
+      { value: "active", label: "Active" },
+      { value: "trial", label: "Trial" },
+      { value: "paused", label: "Paused" },
+      { value: "closed", label: "Closed" },
+      { value: "past-due", label: "Past due" },
+    ],
+  },
+  {
+    id: "plan",
+    label: "Plan",
+    options: [
+      { value: "free", label: "Free" },
+      { value: "plus", label: "Plus" },
+      { value: "team", label: "Team" },
+      { value: "business", label: "Business" },
+      { value: "enterprise", label: "Enterprise" },
+    ],
+  },
+  {
+    id: "region",
+    label: "Region",
+    options: [
+      { value: "africa", label: "Africa" },
+      { value: "americas", label: "Americas" },
+      { value: "asia", label: "Asia" },
+      { value: "europe", label: "Europe" },
+      { value: "oceania", label: "Oceania" },
+    ],
+  },
+  {
+    id: "seats",
+    label: "Seats",
+    options: [
+      { value: "1", label: "1" },
+      { value: "2-10", label: "2-10" },
+      { value: "11-50", label: "11-50" },
+      { value: "51-200", label: "51-200" },
+      { value: "201+", label: "201+" },
+    ],
+  },
+];
+
+interface PageProps {
+  searchParams: Promise<CustomerQuery>;
+}
+
+export default async function Page({ searchParams }: PageProps) {
+  const query = await searchParams;
+  const response = await getCustomers(query);
+  if (!response.ok) {
+    throw new Error("Customers didn't load.");
+  }
+  const customers = await response.json();
+
+  return (
+    <main className="flex flex-col gap-6 p-6">
+      <header className="flex flex-col gap-1">
+        <h1 className="font-semibold text-2xl">Customers</h1>
+        <p className="text-muted-foreground text-sm">
+          Everyone with a plan.
+        </p>
+      </header>
+      <DataTable
+        columns={columns}
+        data={customers}
+        filters={filters}
+        search={{
+          value: query.search,
+          placeholder: "Search customers",
+        }}
+        empty={{
+          title: "No customers match",
+          description: "Try another name, or clear the filters.",
+        }}
+        exportName="customers.csv"
+        defaultSort="joined"
+        pageSize={25}
+        aria-label="Customers"
+      />
+    </main>
+  );
+}`;

const columns = `+"use client";
+
+import { Badge } from "@/components/ui/badge";
+import type { ColumnDef } from "@/components/ui/data-table";
+import { formatDate } from "@/lib/format";
+import type { Customer } from "@/lib/api";
+
+export const columns: ColumnDef<Customer>[] = [
+  {
+    accessorKey: "name",
+    header: "Name",
+    enableSorting: true,
+    enableHiding: false,
+    size: 220,
+  },
+  {
+    accessorKey: "email",
+    header: "Email",
+    enableSorting: true,
+    enableHiding: true,
+    size: 220,
+  },
+  {
+    accessorKey: "status",
+    header: "Status",
+    enableSorting: true,
+    enableHiding: true,
+    size: 120,
+    cell: ({ row }) => <Badge>{row.original.status}</Badge>,
+  },
+  {
+    accessorKey: "plan",
+    header: "Plan",
+    enableSorting: true,
+    enableHiding: true,
+    size: 120,
+  },
+  {
+    accessorKey: "region",
+    header: "Region",
+    enableSorting: true,
+    enableHiding: true,
+    size: 120,
+  },
+  {
+    accessorKey: "seats",
+    header: "Seats",
+    enableSorting: true,
+    enableHiding: true,
+    size: 120,
+    meta: { numeric: true },
+  },
+  {
+    accessorKey: "spend",
+    header: "Spend",
+    enableSorting: true,
+    enableHiding: true,
+    size: 120,
+    meta: { numeric: true },
+    sortDescFirst: true,
+  },
+  {
+    accessorKey: "joined",
+    header: "Joined",
+    enableSorting: true,
+    enableHiding: true,
+    size: 120,
+    sortDescFirst: true,
+    cell: ({ row }) => formatDate(row.original.joined),
+  },
+  {
+    accessorKey: "seen",
+    header: "Last seen",
+    enableSorting: true,
+    enableHiding: true,
+    size: 120,
+    sortDescFirst: true,
+    cell: ({ row }) => formatDate(row.original.seen),
+  },
+];`;

const api = ` import type { Customer } from "./types";
-export async function getCustomers() {
-  return fetch("/api/customers")
+export interface CustomerQuery {
+  search?: string;
+  status?: Customer["status"];
+}
+export async function getCustomers(query: CustomerQuery = {}) {
+  const set = Object.entries(query).filter(([, value]) => value);
+  const params = new URLSearchParams(set);
+  return fetch(\`/api/customers?\${params}\`)
 }`;

/** A run that has stopped to ask before it writes. It is what the block shows without `run`. */
export const runSample: Run = {
  id: "run_7f3a",
  title: "Build a customers page",
  status: "awaiting-approval",
  durationMs: 14_200,
  tokens: 12_400,
  steps: [
    {
      type: "reasoning",
      id: "plan",
      label: "Planned the change",
      durationMs: 6100,
      text: "The dashboard needs a customers table with search, status filters and export.\n\n1. Look for a table in the registry first.\n2. Add it, then write `app/customers/page.tsx` and its columns.\n3. Pass the search and the status to `getCustomers` in `lib/api.ts`.\n4. Run the type check.\n\nWriting files needs an OK, so I'll ask once for all three.",
    },
    {
      type: "tool-call",
      id: "search",
      tool: "kolam_search",
      label: "Searched the Kolam registry",
      detail: "3 results",
      status: "succeeded",
      durationMs: 3900,
      input: { query: "data table filters export" },
      output: {
        results: [
          { name: "data-table-01", title: "Data table", match: 0.94 },
          { name: "table-export-csv", title: "Export to CSV", match: 0.81 },
          { name: "table-facets", title: "Table facets", match: 0.77 },
        ],
      },
    },
    {
      type: "tool-call",
      id: "add",
      tool: "shell",
      label: "Ran npx kolam add data-table-01",
      status: "succeeded",
      durationMs: 4200,
      input: { command: "npx kolam add data-table-01" },
      output:
        "✔ Added data-table-01 to components/blocks\n✔ Added data-table and badge to components/ui\n! badge.tsx was already there. Your copy is kept.",
    },
    {
      type: "tool-call",
      id: "edit",
      tool: "files.write",
      label: "Edit 3 files",
      status: "awaiting-approval",
      input: { files: ["app/customers/page.tsx", "…/columns.tsx", "lib/api.ts"] },
      files: [
        {
          path: "app/customers/page.tsx",
          status: "added",
          additions: 96,
          deletions: 0,
          diff: page,
        },
        {
          path: "app/customers/columns.tsx",
          status: "added",
          additions: 80,
          deletions: 0,
          diff: columns,
        },
        { path: "lib/api.ts", status: "changed", additions: 8, deletions: 2, diff: api },
      ],
    },
    {
      type: "tool-call",
      id: "types",
      tool: "shell",
      label: "Run the type check",
      status: "pending",
      input: { command: "npx tsc --noEmit" },
    },
  ],
};
