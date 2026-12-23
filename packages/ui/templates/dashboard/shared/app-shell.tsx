"use client";

import type { ReactNode } from "react";
import { Sidebar02 } from "../../../blocks/sidebar-02/sidebar-02";
import { account, appNav, brand } from "./navigation";

/** The app's frame: the main sidebar, and a page beside it. */
export function AppShell({
  currentPath,
  sidebarOpen,
  children,
}: {
  /** The address of the page being shown, so its link is marked. */
  currentPath: string;
  /** Whether the sidebar starts expanded, when the server knows from its cookie. */
  sidebarOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <Sidebar02
      brand={brand}
      groups={appNav}
      account={account}
      currentPath={currentPath}
      defaultOpen={sidebarOpen}
    >
      <main className="min-w-0 flex-1">{children}</main>
    </Sidebar02>
  );
}
