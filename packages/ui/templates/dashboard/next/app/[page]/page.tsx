import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findUpcoming } from "../../../shared/navigation";
import { UpcomingPage } from "../../../shared/upcoming-page";
import { DashboardShell } from "../../components/dashboard-shell";
import { readSidebarOpen } from "../../components/sidebar-state";

interface Props {
  params: Promise<{ page: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const link = findUpcoming((await params).page);
  return link ? { title: `${link.label} · Lumen` } : {};
}

/** The sidebar's pages that wait for content. Give one a folder of its own once you build it. */
export default async function Page({ params }: Props) {
  const { page } = await params;
  if (!findUpcoming(page)) notFound();
  return (
    <DashboardShell sidebarOpen={await readSidebarOpen()}>
      <UpcomingPage page={page} />
    </DashboardShell>
  );
}
