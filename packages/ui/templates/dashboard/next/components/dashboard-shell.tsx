"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { DashboardApp } from "../../shared/dashboard-app";

/** Hands the app's links to Next.js. */
export function DashboardShell({
  sidebarOpen,
  children,
}: {
  /** What the sidebar's cookie says, so the first paint is already right. */
  sidebarOpen?: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  return (
    <DashboardApp navigate={router.push} sidebarOpen={sidebarOpen}>
      {children}
    </DashboardApp>
  );
}
