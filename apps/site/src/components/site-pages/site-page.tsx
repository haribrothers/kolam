import type { ReactNode } from "react";
import { phaseContext, siteEnvironment } from "@/lib/build";
import { sectionTabs } from "@/lib/site-nav";
import { PageHeading } from "./page-heading";
import { SectionTabs } from "./section-tabs";

export interface SitePageProps {
  title: string;
  /** A sentence or two under the title; left out where the page says it elsewhere. */
  lead?: ReactNode;
  /** Buttons at the end of the heading row on a wide screen. */
  actions?: ReactNode;
  /** The path to a page inside a section, over its title. */
  breadcrumb?: ReactNode;
  /** A badge beside the title, such as a release stage. */
  badge?: ReactNode;
  /**
   * The page's address. A page in a header group gets tabs linking the group's pages, once the
   * group shows more than one.
   */
  current?: string;
  /** The wide width (1440 px), for tool pages with a control rail beside a large preview. */
  wide?: boolean;
  /** Extra classes for the page, such as a background on an internal sheet. */
  className?: string;
  children: ReactNode;
}

/**
 * The layout every top-level site page uses: the page width, the same padding, an h1 and lead,
 * and, for a page in a group, section tabs.
 */
export function SitePage({
  title,
  lead,
  actions,
  breadcrumb,
  badge,
  current,
  wide,
  className,
  children,
}: SitePageProps) {
  const tabs = current ? sectionTabs(current, phaseContext, siteEnvironment) : undefined;
  return (
    <main
      data-slot="site-page"
      className={`mx-auto flex w-full flex-col gap-8 px-4 py-10 lg:px-6 lg:py-14 ${
        wide ? "max-w-360" : "max-w-page"
      } ${className ?? ""}`}
    >
      <div className="flex flex-col gap-6">
        <PageHeading
          title={title}
          lead={lead}
          actions={actions}
          breadcrumb={breadcrumb}
          badge={badge}
        />
        {tabs && current ? (
          <SectionTabs label={tabs.label} pages={tabs.pages} current={current} />
        ) : null}
      </div>
      {children}
    </main>
  );
}
