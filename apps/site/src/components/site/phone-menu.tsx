"use client";

import { Button } from "@internal/ui/components/button";
import { Icon } from "@internal/ui/components/icon";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@internal/ui/components/sheet";
import { focusRing } from "@internal/ui/system/control";
import Link from "next/link";
import { useEffect, useState } from "react";
import { type HeaderItem, type NavLink, repositoryUrl, studioPath } from "@/lib/site-nav";
import { GitHubIcon } from "./icons";
import { ThemeToggle } from "./theme";

/** The width from which the header row shows every item itself. */
const wideQuery = "(min-width: 1024px)";

/** Items the sheet leaves to its foot instead of its list. */
const footHrefs = new Set([studioPath, "/pricing"]);

export interface PhoneMenuProps {
  nav: HeaderItem[];
  current: string | undefined;
  openStudio: boolean;
  /** From 768 px the header row holds this many items, so the sheet leaves them out. */
  tabletItems?: number;
}

const linkClass = `flex min-h-touch-min items-center rounded-control px-3 text-base text-foreground hover:bg-hover aria-[current=page]:bg-nav-active aria-[current=page]:font-medium ${focusRing}`;

/**
 * The menu button's sheet, from the right: below 768 px every header item, each menu a heading
 * with its pages under it and the current page marked; from 768 to 1023 px the items the header
 * row has no room for. Then the theme toggle and GitHub, with Pricing and Open Studio at the foot.
 * It closes on Esc, the scrim, a link, or when the screen grows to 1024 px.
 */
export function PhoneMenu({ nav, current, openStudio, tabletItems = 5 }: PhoneMenuProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const media = matchMedia(wideQuery);
    const onChange = () => {
      if (media.matches) setOpen(false);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const close = () => setOpen(false);
  const pricing = nav.find((item) => item.kind === "link" && item.href === "/pricing");
  const pageLink = (link: NavLink) => (
    <Link
      href={link.href}
      aria-current={current === link.href ? "page" : undefined}
      onClick={close}
      className={linkClass}
    >
      {link.label}
    </Link>
  );

  return (
    <Sheet open={open} onOpenChange={setOpen} side="right">
      <SheetTrigger
        render={<Button variant="ghost" size="icon" className="lg:hidden" />}
        aria-label="Open menu"
      >
        <Icon name="menu" />
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Menu</SheetTitle>
        </SheetHeader>
        <SheetBody className="flex flex-col gap-4">
          <nav aria-label="Main">
            <ul className="flex flex-col gap-1">
              {nav.map((item, index) => {
                if (item.kind === "link" && footHrefs.has(item.href)) return null;
                // From 768 px the header row shows these itself.
                const inRow = index < tabletItems ? "md:hidden" : undefined;
                if (item.kind === "link") {
                  return (
                    <li key={item.href} className={inRow}>
                      {pageLink(item)}
                    </li>
                  );
                }
                const headingId = `phone-menu-${item.label.toLowerCase()}`;
                return (
                  <li key={item.label} className={`mt-3 flex flex-col gap-1 ${inRow ?? ""}`}>
                    <h2
                      id={headingId}
                      className="px-3 font-medium text-muted-foreground text-xs uppercase tracking-wide"
                    >
                      {item.label}
                    </h2>
                    <ul aria-labelledby={headingId} className="flex flex-col gap-1">
                      {item.pages.map((page) => (
                        <li key={page.href}>{pageLink(page)}</li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="flex items-center justify-between gap-2 border-border border-t px-3 pt-4">
            <span className="text-muted-foreground">Theme</span>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Star Kolam on GitHub"
                render={<a href={repositoryUrl} />}
              >
                <GitHubIcon />
              </Button>
              <ThemeToggle />
            </div>
          </div>
        </SheetBody>
        {pricing || openStudio ? (
          <SheetFooter className="grid grid-cols-2 gap-2">
            {pricing && pricing.kind === "link" ? (
              <Button
                variant="outline"
                size="lg"
                className={openStudio ? undefined : "col-span-2"}
                render={
                  <Link
                    href={pricing.href}
                    onClick={close}
                    aria-current={current === pricing.href ? "page" : undefined}
                  />
                }
              >
                {pricing.label}
              </Button>
            ) : null}
            {openStudio ? (
              <Button
                size="lg"
                className={pricing ? undefined : "col-span-2"}
                render={<Link href={studioPath} onClick={close} />}
              >
                Open Studio
              </Button>
            ) : null}
          </SheetFooter>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
