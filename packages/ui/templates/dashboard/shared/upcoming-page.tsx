import { AppShell } from "./app-shell";
import { findUpcoming } from "./navigation";
import { PageToFill } from "./page-to-fill";

/** One of the sidebar's pages without content yet, such as `/reports`. */
export function UpcomingPage({ page, sidebarOpen }: { page: string; sidebarOpen?: boolean }) {
  const link = findUpcoming(page);
  if (!link) return null;
  return (
    <AppShell currentPath={link.href} sidebarOpen={sidebarOpen}>
      <div className="p-4 sm:p-6">
        <PageToFill title={link.label} icon={link.icon} text="Add this page’s content here." />
      </div>
    </AppShell>
  );
}
