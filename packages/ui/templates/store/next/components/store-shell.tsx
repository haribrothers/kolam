"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { StoreApp } from "../../shared/store-app";

/** Hands the shop's links to Next.js. */
export function StoreShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  return <StoreApp navigate={router.push}>{children}</StoreApp>;
}
