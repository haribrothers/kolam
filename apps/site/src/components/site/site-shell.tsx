import type { ReactNode } from "react";
import { phaseContext, siteEnvironment } from "@/lib/build";
import { searchDialogProps } from "@/lib/site-content";
import {
  footerColumns,
  headerNav,
  phoneFooterLinks,
  showsOpenStudio,
  showsPreviewChip,
} from "@/lib/site-nav";
import { showcaseEntries } from "@/lib/site-pages";
import { Footer } from "./footer";
import { Header } from "./header";
import { SearchProvider } from "./search";

/** The header, main content and footer that every site page shares. */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <SearchProvider {...searchDialogProps()}>
      <div className="flex min-h-dvh flex-col">
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-(--z-modal) focus:rounded-control focus:bg-background focus:px-3 focus:py-2 focus:shadow-focus-ring"
        >
          Skip to content
        </a>
        <Header
          nav={headerNav(phaseContext, siteEnvironment)}
          openStudio={showsOpenStudio(phaseContext)}
          previewChip={showsPreviewChip(phaseContext)}
        />
        <div id="content" className="flex flex-1 flex-col">
          {children}
        </div>
        <Footer
          columns={footerColumns(phaseContext, showcaseEntries().length)}
          phoneLinks={phoneFooterLinks(phaseContext)}
        />
      </div>
    </SearchProvider>
  );
}
