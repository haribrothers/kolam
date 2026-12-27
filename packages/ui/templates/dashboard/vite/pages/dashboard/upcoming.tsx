import { useParams } from "react-router";
import { MissingPage } from "../../../shared/missing-page";
import { findUpcoming } from "../../../shared/navigation";
import { UpcomingPage } from "../../../shared/upcoming-page";
import { DashboardShell } from "../../components/dashboard-shell";

/** The sidebar's pages that wait for content. Give one a route of its own once you build it. */
export default function DashboardUpcoming() {
  const { page = "" } = useParams();
  const link = findUpcoming(page);
  return (
    <DashboardShell title={link?.label ?? "Not found"}>
      {link ? <UpcomingPage page={page} /> : <MissingPage />}
    </DashboardShell>
  );
}
