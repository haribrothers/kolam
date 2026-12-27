import type { Metadata } from "next";
import { SettingsPage } from "../../../../shared/settings-page";
import { DashboardShell } from "../../../components/dashboard-shell";

export const metadata: Metadata = { title: "Appearance · Lumen" };

export default function Page() {
  return (
    <DashboardShell>
      <SettingsPage page="appearance" />
    </DashboardShell>
  );
}
