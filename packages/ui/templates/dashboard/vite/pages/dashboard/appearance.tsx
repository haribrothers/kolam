import { SettingsPage } from "../../../shared/settings-page";
import { DashboardShell } from "../../components/dashboard-shell";

export default function DashboardAppearance() {
  return (
    <DashboardShell title="Appearance">
      <SettingsPage page="appearance" />
    </DashboardShell>
  );
}
