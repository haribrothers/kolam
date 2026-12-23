import { SideColumn } from "./side-column";
import { SiteFrame } from "./site-frame";

/** A page that is still to come: `/work`, `/talks` or `/about`, by its name in the header. */
export function ComingSoonPage({ title, path }: { title: string; path: string }) {
  return (
    <SiteFrame currentPath={path}>
      <div className="grid gap-x-14 gap-y-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,18.75rem)]">
        <div className="min-w-0 pt-2">
          <h1 className="h1">{title}</h1>
          <p className="lead mt-3 text-muted-foreground">Coming soon.</p>
        </div>
        <SideColumn />
      </div>
    </SiteFrame>
  );
}
