import { MissingPage } from "../../../../shared/missing-page";
import { DashboardShell } from "../../../components/dashboard-shell";

export default function NotFound() {
  return (
    <DashboardShell>
      <MissingPage />
    </DashboardShell>
  );
}
