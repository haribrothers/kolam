import { useParams } from "react-router";
import { MissingPage } from "../../../shared/missing-page";
import { findSettingsPage } from "../../../shared/navigation";
import { SettingsPage } from "../../../shared/settings-page";
import { DashboardShell } from "../../components/dashboard-shell";

export default function DashboardSettings() {
  const { page = "" } = useParams();
  const link = findSettingsPage(page);
  return (
    <DashboardShell title={link?.label ?? "Not found"}>
      {link ? <SettingsPage page={page} /> : <MissingPage />}
    </DashboardShell>
  );
}
