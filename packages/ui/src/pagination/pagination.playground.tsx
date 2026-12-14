"use client";

import { useState } from "react";
import { Pagination, type PaginationProps } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = { page: 2, pageCount: 10 };

/** One Pagination with exactly the props the docs preview sets, starting on the chosen page. */
export function PaginationPlayground({ page: start = 2, ...props }: Partial<PaginationProps>) {
  const [page, setPage] = useState(start);
  return <Pagination pageCount={10} {...props} page={page} onPageChange={setPage} />;
}
