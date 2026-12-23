"use client";

import { useReducedMotion } from "@kolamui/motion";
import { type MouseEvent, useRef, useState } from "react";
import { Button } from "../../../src/button";
import { Icon } from "../../../src/icon";
import { NavigationMenu } from "../../../src/navigation-menu";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../../../src/sheet";
import { header, type PageLink } from "./content";
import { goToSection } from "./section-links";

/**
 * The page's header. It stays at the top while the page scrolls under it, and under 768 px its
 * links move into a sheet.
 */
export function SiteHeader() {
  const { brand, links, signIn, start } = header;
  return (
    <header
      data-slot="site-header"
      data-chrome=""
      className="sticky top-0 z-(--z-sticky) border-border border-b bg-background/90 px-4 sm:px-6 backdrop-filter-[var(--chrome-filter,blur(12px))]"
    >
      <div className="mx-auto flex h-16 max-w-page items-center gap-4">
        <a
          href="#content"
          className="flex items-center gap-2 rounded-badge font-semibold text-base text-foreground no-underline outline-none focus-visible:shadow-focus-ring pointer-coarse:min-h-touch-min"
        >
          <span aria-hidden="true" className="size-6 rounded-badge bg-primary" />
          {brand}
        </a>
        <NavigationMenu items={links} className="max-md:hidden" />
        <div className="ms-auto flex items-center gap-2">
          <Button variant="ghost" className="max-md:hidden" render={<a href={signIn.href} />}>
            {signIn.label}
          </Button>
          <Button render={<a href={start.href} />}>{start.label}</Button>
          <PhoneMenu title={brand} links={[...links, signIn]} />
        </div>
      </div>
    </header>
  );
}

/** The links in a sheet, for screens under 768 px. */
function PhoneMenu({ title, links }: { title: string; links: PageLink[] }) {
  const [open, setOpen] = useState(false);
  const reducedMotion = useReducedMotion();
  const picked = useRef<string>(undefined);

  // The page can't scroll or take the focus while the sheet holds both, so the section waits until
  // the sheet has given them back.
  const arrive = () => {
    const hash = picked.current;
    picked.current = undefined;
    if (hash) goToSection(hash, reducedMotion);
  };
  const pick = (event: MouseEvent<HTMLAnchorElement>) => {
    const href = event.currentTarget.getAttribute("href") ?? "";
    if (href.startsWith("#") && document.getElementById(href.slice(1))) {
      event.preventDefault();
      // The section links above the sheet have nothing left to do.
      event.stopPropagation();
      picked.current = href;
    }
    setOpen(false);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {/* The closing sheet gives the focus back to its button, which sends it on from there. */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: it only hears its button take the focus */}
      <span className="contents md:hidden" onFocus={arrive}>
        <SheetTrigger variant="ghost" size="icon" aria-label="Open menu" className="md:hidden">
          <Icon name="menu" />
        </SheetTrigger>
      </span>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <nav aria-label="Main">
            <ul className="flex flex-col gap-1">
              {links.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    onClick={pick}
                    className="flex min-h-touch-min items-center rounded-control px-2.5 font-medium text-base text-foreground no-underline outline-none transition-colors duration-(--duration-fast) ease-standard hover:bg-hover focus-visible:shadow-focus-ring"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}
