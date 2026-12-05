"use client";

import { Button } from "@internal/ui/components/button";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@internal/ui/components/sheet";
import { focusRing } from "@internal/ui/system/control";
import Link from "next/link";
import { useEffect, useState } from "react";
import { type NavLink, studioPath } from "@/lib/site-nav";
import { MenuIcon } from "./icons";
import { ThemeToggle } from "./theme";

/** The width from which the header shows every link itself. */
const wideQuery = "(min-width: 768px)";

export interface PhoneMenuProps {
  nav: NavLink[];
  current: string | undefined;
  openStudio: boolean;
}

/**
 * The phone header's menu: a sheet from the right with the header's links, the theme toggle and
 * Open Studio. It closes on Esc, the scrim, a link, or when the screen grows past 768 px.
 */
export function PhoneMenu({ nav, current, openStudio }: PhoneMenuProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const media = matchMedia(wideQuery);
    const onChange = () => {
      if (media.matches) setOpen(false);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  return (
    <Sheet open={open} onOpenChange={setOpen} side="right">
      <SheetTrigger
        render={<Button variant="ghost" size="icon" className="md:hidden" />}
        aria-label="Open menu"
      >
        <MenuIcon />
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Menu</SheetTitle>
        </SheetHeader>
        <SheetBody className="flex flex-col gap-4">
          <nav aria-label="Main">
            <ul className="flex flex-col">
              {nav.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={current === link.href ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={`flex min-h-touch-min items-center rounded-control px-3 text-base text-foreground hover:bg-hover aria-[current=page]:bg-nav-active aria-[current=page]:font-medium ${focusRing}`}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center justify-between border-border border-t px-3 pt-4">
            <span className="text-muted-foreground">Theme</span>
            <ThemeToggle />
          </div>
          {openStudio ? (
            <Button size="lg" render={<Link href={studioPath} onClick={() => setOpen(false)} />}>
              Open Studio
            </Button>
          ) : null}
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}
