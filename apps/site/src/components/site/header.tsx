"use client";

import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { Kbd } from "@internal/ui/components/kbd";
import { focusRing } from "@internal/ui/system/control";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { currentSection, type NavLink, repositoryUrl, studioPath } from "@/lib/site-nav";
import { GitHubIcon, KolamMark, SearchIcon } from "./icons";
import { PhoneMenu } from "./phone-menu";
import { useSearchDialog } from "./search";
import { chromeLink } from "./styles";
import { ThemeToggle } from "./theme";

export interface HeaderProps {
  nav: NavLink[];
  openStudio: boolean;
  previewChip: boolean;
}

/**
 * The sticky site header: logo, sections, docs search, GitHub, the theme toggle and Open Studio.
 * Below 1024 px the search field and the GitHub link shrink to their icons and the Preview chip
 * goes, so every section fits; below 768 px it keeps only the logo, a search button and the menu
 * button.
 */
export function Header({ nav, openStudio, previewChip }: HeaderProps) {
  const pathname = usePathname() ?? "/";
  const current = currentSection(pathname, nav);
  const { openSearch } = useSearchDialog();

  return (
    <header className="sticky top-0 z-(--z-sticky) border-border border-b bg-background">
      <div className="mx-auto flex h-16 max-w-page items-center gap-4 px-4 lg:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className={`flex items-center gap-2 rounded-badge font-semibold text-foreground text-lg tracking-tight pointer-coarse:min-h-touch-min ${focusRing}`}
          >
            <KolamMark className="size-6" />
            kolam
          </Link>
          {previewChip ? (
            <Link href="/changelog" className={`hidden rounded-badge lg:inline-flex ${focusRing}`}>
              <Badge variant="outline">Preview</Badge>
              <span className="sr-only"> (read the changelog)</span>
            </Link>
          ) : null}
        </div>

        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-3 text-sm lg:gap-5">
            {nav.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={current === link.href ? "page" : undefined}
                  className={chromeLink}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ms-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => openSearch()}
            aria-keyshortcuts="Meta+K Control+K"
            className={`hidden h-control items-center gap-2 rounded-control border border-input bg-background px-3 text-muted-foreground text-sm transition-colors duration-(--duration-fast) ease-standard hover:border-input-hover md:inline-flex lg:w-56 ${focusRing}`}
          >
            <SearchIcon className="size-icon-md shrink-0" />
            {/* Below 1024 px the field keeps its icon and shortcut, so every section fits. */}
            <span className="max-lg:sr-only">Search docs</span>
            <Kbd keys={["mod", "K"]} className="ms-auto" />
          </button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Search docs"
            className="md:hidden"
            onClick={() => openSearch()}
          >
            <SearchIcon />
          </Button>

          <Button
            variant="ghost"
            className="hidden md:inline-flex max-lg:w-control max-lg:px-0"
            render={<a href={repositoryUrl} />}
            startIcon={<GitHubIcon />}
          >
            <span className="sr-only">Star Kolam on GitHub</span>
            <span aria-hidden="true" className="max-lg:hidden">
              Star on GitHub
            </span>
          </Button>

          <ThemeToggle className="max-md:hidden" />

          {openStudio ? (
            <Button className="max-md:hidden" render={<Link href={studioPath} />}>
              Open Studio
            </Button>
          ) : null}

          <PhoneMenu nav={nav} current={current} openStudio={openStudio} />
        </div>
      </div>
    </header>
  );
}
