"use client";

import { useState } from "react";
import { Pagination } from ".";

export function PaginationDemo() {
  const [page, setPage] = useState(2);
  const [compactPage, setCompactPage] = useState(2);
  const [pageSize, setPageSize] = useState(25);
  return (
    <div className="flex flex-col gap-8">
      <Pagination page={page} pageCount={10} onPageChange={setPage} />
      <Pagination
        aria-label="Pagination, links"
        page={5}
        pageCount={10}
        getHref={(n) => `?page=${n}`}
      />
      <Pagination
        aria-label="Pagination, compact"
        variant="compact"
        page={compactPage}
        pageCount={10}
        onPageChange={setCompactPage}
      />
      <Pagination
        aria-label="Pagination, with page size"
        page={page}
        pageCount={10}
        onPageChange={setPage}
        pageSize={pageSize}
        pageSizeOptions={[10, 25, 50]}
        onPageSizeChange={setPageSize}
      />
      <p role="status" className="text-muted-foreground text-sm">
        {`Showing page ${page}, ${pageSize} rows per page`}
      </p>
    </div>
  );
}
