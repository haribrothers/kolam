"use client";

import type { ReactNode } from "react";
import { Sidebar02 } from "../../../blocks/sidebar-02/sidebar-02";
import { useApp } from "./dashboard-app";
import { account, appNav, brand, withAddresses } from "./navigation";

/** The app's frame: the main sidebar, and a page beside it. */
export function AppShell({
  currentPath,
  children,
}: {
  /** The page being shown, such as `/reports`, so its link is marked. */
  currentPath: string;
  children: ReactNode;
}) {
  const { address, sidebarOpen } = useApp();
  return (
    <Sidebar02
      brand={{ ...brand, href: address(brand.href) }}
      groups={withAddresses(appNav, address)}
      account={account}
      currentPath={address(currentPath)}
      defaultOpen={sidebarOpen}
    >
      <main className="min-w-0 flex-1">{children}</main>
    </Sidebar02>
  );
}
