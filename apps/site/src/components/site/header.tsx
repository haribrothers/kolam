"use client";

import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { Icon } from "@internal/ui/components/icon";
import { Kbd } from "@internal/ui/components/kbd";
import {
  NavigationMenu,
  type NavigationMenuItem,
  NavigationMenuLink,
} from "@internal/ui/components/navigation-menu";
import { focusRing } from "@internal/ui/system/control";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type KeyboardEvent, useMemo } from "react";
import {
  currentGroup,
  currentSection,
  type HeaderItem,
  type NavPage,
  repositoryUrl,
  studioPath,
} from "@/lib/site-nav";
import { GitHubIcon, KolamMark } from "./icons";
import { PhoneMenu } from "./phone-menu";
import { useSearchDialog } from "./search";
import { ThemeToggle } from "./theme";

/**
 * From 768 to 1023 px the header row holds this many items; the rest move into the menu button,
 * in header order.
 */
export const tabletItems = 5;

export interface HeaderProps {
  nav: HeaderItem[];
  openStudio: boolean;
  previewChip: boolean;
}

/** Arrow keys move between a menu's entries, wrapping at the ends; Home and End jump. */
function moveBetweenEntries(event: KeyboardEvent<HTMLElement>) {
  const keys = ["ArrowDown", "ArrowUp", "Home", "End"];
  if (!keys.includes(event.key)) return;
  const links = [...event.currentTarget.querySelectorAll<HTMLElement>("a[href]")];
  const at = links.indexOf(document.activeElement as HTMLElement);
  if (links.length === 0) return;
  event.preventDefault();
  const next =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? links.length - 1
        : event.key === "ArrowDown"
          ? (at + 1) % links.length
          : (at - 1 + links.length) % links.length;
  links[next]?.focus();
}

/** The open panel's first entry, once the panel is in the page. */
function focusFirstEntry(attempts = 10) {
  const entry = document.querySelector<HTMLElement>(
    "[data-slot=navigation-menu-panel] a[data-slot=navigation-menu-link]",
  );
  if (entry) entry.focus();
  else if (attempts > 0) requestAnimationFrame(() => focusFirstEntry(attempts - 1));
}

/** Down arrow on a menu's trigger opens the menu if it is closed and moves to its first entry. */
function enterMenu(event: KeyboardEvent<HTMLElement>) {
  const trigger = (event.target as HTMLElement).closest<HTMLElement>(
    "[data-slot=navigation-menu-trigger]",
  );
  if (!trigger || event.key !== "ArrowDown") return;
  event.preventDefault();
  event.stopPropagation();
  if (trigger.getAttribute("aria-expanded") !== "true") trigger.click();
  focusFirstEntry();
}

/** A header menu's panel: each page with its icon, name and one-line description. */
function MenuPanel({ pages, current }: { pages: readonly NavPage[]; current?: string }) {
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the arrow keys move focus between the links inside.
    <div className="flex w-80 flex-col gap-0.5 sm:col-span-2" onKeyDown={moveBetweenEntries}>
      {pages.map((page) => (
        <NavigationMenuLink
          key={page.href}
          href={page.href}
          title={page.label}
          description={page.description}
          icon={<Icon name={page.icon} />}
          active={current === page.href}
          className="min-w-0"
        />
      ))}
    </div>
  );
}

/**
 * The sticky site header: logo, the Preview chip, Docs, Components, the Data, Animation, Styling,
 * Graphics and Patterns menus, Studio and Pricing, docs search, GitHub, the theme toggle and Open
 * Studio. Under 1280 px search shrinks to an icon, which leaves the menus their room, and from 768 to
 * 1023 px the items that don't fit move into the menu button; below 768 px the row keeps only the logo, a search button and the menu button.
 */
export function Header({ nav, openStudio, previewChip }: HeaderProps) {
  const pathname = usePathname() ?? "/";
  const current = currentSection(pathname, nav);
  const group = currentGroup(pathname, nav);
  const { openSearch } = useSearchDialog();

  const items = useMemo<NavigationMenuItem[]>(
    () =>
      nav.map((item, index) => {
        const className = index >= tabletItems ? "max-lg:hidden" : undefined;
        if (item.kind === "menu") {
          return {
            label: item.label,
            active: group === item.label,
            content: <MenuPanel pages={item.pages} current={current} />,
            className,
          };
        }
        return { label: item.label, href: item.href, active: current === item.href, className };
      }),
    [nav, current, group],
  );

  return (
    <header className="sticky top-0 z-(--z-sticky) border-border border-b bg-background">
      <div className="mx-auto flex h-16 max-w-page items-center gap-4 px-4 lg:px-6">
        <div className="flex shrink-0 items-center gap-3">
          <Link
            href="/"
            className={`flex items-center gap-2 rounded-badge font-semibold text-foreground text-lg tracking-tight pointer-coarse:min-h-touch-min ${focusRing}`}
          >
            <KolamMark className="size-6" />
            kolam
          </Link>
          {previewChip ? (
            <Link href="/changelog" className={`hidden rounded-badge md:inline-flex ${focusRing}`}>
              <Badge variant="outline">Preview</Badge>
              <span className="sr-only"> (read the changelog)</span>
            </Link>
          ) : null}
        </div>

        <div className="contents" onKeyDownCapture={enterMenu}>
          {/* A new page closes the open menu. */}
          <NavigationMenu
            key={pathname}
            items={items}
            aria-label="Main"
            chevrons
            className="max-md:hidden"
          />
        </div>

        <div className="ms-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => openSearch()}
            aria-keyshortcuts="Meta+K Control+K"
            className={`hidden h-control w-56 items-center gap-2 rounded-control border border-input bg-background px-3 text-muted-foreground text-sm transition-colors duration-(--duration-fast) ease-standard hover:border-input-hover xl:inline-flex ${focusRing}`}
          >
            <Icon name="search" className="shrink-0" />
            <span>Search</span>
            <Kbd keys={["mod", "K"]} className="ms-auto" />
          </button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Search"
            aria-keyshortcuts="Meta+K Control+K"
            className="xl:hidden"
            onClick={() => openSearch()}
          >
            <Icon name="search" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            aria-label="Star Kolam on GitHub"
            className="max-lg:hidden"
            render={<a href={repositoryUrl} />}
          >
            <GitHubIcon />
          </Button>

          <ThemeToggle className="max-lg:hidden" />

          {openStudio ? (
            <Button className="max-lg:hidden" render={<Link href={studioPath} />}>
              Open Studio
            </Button>
          ) : null}

          <PhoneMenu
            nav={nav}
            current={current}
            openStudio={openStudio}
            tabletItems={tabletItems}
          />
        </div>
      </div>
    </header>
  );
}
