"use client";

import { Charts01 } from "@internal/ui/blocks/charts-01";
import { DataTable01 } from "@internal/ui/blocks/data-table-01";
import { largeCustomers } from "@internal/ui/blocks/data-table-01/sample-data-large";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { type DataBlockName, dataBlockState } from "@/lib/data-pages";

function DataTableView() {
  const state = dataBlockState(useSearchParams().get("state") ?? undefined);
  if (state === "loading") return <DataTable01 status="loading" />;
  if (state === "error") return <DataTable01 status="error" onRetry={() => {}} />;
  if (state === "empty") return <DataTable01 data={[]} />;
  if (state === "virtualize") {
    return (
      <DataTable01
        data={largeCustomers}
        virtualize
        storageKey="kolam-data-table-01-columns-large"
      />
    );
  }
  return <DataTable01 />;
}

/** The live block, with `?state=loading|error|empty|virtualize` for reviews and checks. */
export function DataBlockView({ name }: { name: DataBlockName }) {
  if (name === "charts-01") return <Charts01 />;
  return (
    <Suspense fallback={<DataTable01 status="loading" />}>
      <DataTableView />
    </Suspense>
  );
}
