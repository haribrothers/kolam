"use client";

import { Dashboard01 } from "../../../blocks/dashboard-01/dashboard-01";
import { lumen } from "../../../blocks/dashboard-01/sample-data";
import { AppShell } from "./app-shell";
import { useApp } from "./dashboard-app";

/** The overview at `/`. Its numbers are a sample: give it your own in their place. */
export function OverviewPage() {
  const { address } = useApp();
  return (
    <AppShell currentPath="/">
      <Dashboard01 {...lumen} customersHref={address("/customers")} />
    </AppShell>
  );
}
