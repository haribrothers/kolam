import type { Metadata } from "next";
import { OverviewPage } from "../../shared/overview-page";
import { DashboardShell } from "../components/dashboard-shell";
import { readSidebarOpen } from "../components/sidebar-state";

export const metadata: Metadata = {
  title: "Overview · Lumen",
  description: "Revenue, customers and what happened lately.",
};

export default async function Page() {
  return (
    <DashboardShell sidebarOpen={await readSidebarOpen()}>
      <OverviewPage />
    </DashboardShell>
  );
}
