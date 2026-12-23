import { Dashboard01 } from "../../../blocks/dashboard-01/dashboard-01";
import { AppShell } from "./app-shell";

/** The overview at `/`. Give `Dashboard01` your own `data`, `customers` and `activity`. */
export function OverviewPage({ sidebarOpen }: { sidebarOpen?: boolean }) {
  return (
    <AppShell currentPath="/" sidebarOpen={sidebarOpen}>
      <Dashboard01 />
    </AppShell>
  );
}
