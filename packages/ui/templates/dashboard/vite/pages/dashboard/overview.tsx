import { OverviewPage } from "../../../shared/overview-page";
import { DashboardShell } from "../../components/dashboard-shell";

export default function DashboardOverview() {
  return (
    <DashboardShell title="Overview">
      <OverviewPage />
    </DashboardShell>
  );
}
