import type { ReactNode } from "react";
import { DocsMenu } from "@/components/docs/docs-menu";
import { DocsSidebar } from "@/components/docs/docs-sidebar";
import { withLooksLink } from "@/lib/looks-page";
import type { Release } from "@/lib/release";
import { source } from "@/lib/source";

/** The docs shell: the sidebar beside the page from 1024 px, in the "Docs menu" sheet below. */
export default function DocsLayout({ children }: { children: ReactNode }) {
  const tree = withLooksLink(source.getPageTree());
  const releases: Record<string, Release> = Object.fromEntries(
    source.getPages().map((page) => [page.url, page.data.release]),
  );
  return (
    <div className="mx-auto flex w-full max-w-360 flex-1">
      <div className="hidden w-docs-nav-width shrink-0 border-border border-e lg:block">
        <div className="sticky top-16 max-h-[calc(100dvh-4rem)] overflow-y-auto px-4 py-8">
          <DocsSidebar tree={tree} releases={releases} />
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="border-border border-b px-4 py-3 lg:hidden">
          <DocsMenu tree={tree} releases={releases} />
        </div>
        {children}
      </div>
    </div>
  );
}
