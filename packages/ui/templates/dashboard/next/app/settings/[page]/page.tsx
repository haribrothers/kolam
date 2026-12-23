import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findSettingsPage, settingsSlugs } from "../../../../shared/navigation";
import { SettingsPage } from "../../../../shared/settings-page";
import { DashboardShell } from "../../../components/dashboard-shell";

interface Props {
  params: Promise<{ page: string }>;
}

// Appearance has a folder of its own.
export const generateStaticParams = () =>
  settingsSlugs.filter((page) => page !== "appearance").map((page) => ({ page }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const link = findSettingsPage((await params).page);
  return link ? { title: `${link.label} · Lumen` } : {};
}

export default async function Page({ params }: Props) {
  const { page } = await params;
  if (!findSettingsPage(page)) notFound();
  return (
    <DashboardShell>
      <SettingsPage page={page} />
    </DashboardShell>
  );
}
