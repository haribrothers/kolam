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
import { useEffect, useState } from "react";
import { DocsSidebar, type DocsSidebarProps } from "@/components/docs/docs-sidebar";
import { EffectNav } from "@/components/effects/effect-nav";
import { PresetNav } from "@/components/motion/preset-nav";
import { MenuIcon } from "@/components/site/icons";
import type { PresetNavGroup } from "@/lib/preset-page";
import { ComponentNav, type ComponentNavProps } from "./component-nav";

/** A preset page's menu: the presets by group. */
interface PresetMenu {
  section: "motion";
  groups: readonly PresetNavGroup[];
  current: string;
}

/** The width from which the component menu sits beside the page instead of in this sheet. */
const wideQuery = "(min-width: 1024px)";

/**
 * Below 1024 px a component, effect or preset page's menu opens from this button as a sheet from the left:
 * the section's pages and its "All" link, then the rest of the docs.
 */
export function ComponentMenu({
  nav,
  tree,
  releases,
}: {
  nav: ComponentNavProps | PresetMenu;
  tree: DocsSidebarProps["tree"];
  releases: DocsSidebarProps["releases"];
}) {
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
    <Sheet open={open} onOpenChange={setOpen} side="left">
      <SheetTrigger render={<Button variant="outline" startIcon={<MenuIcon />} />}>
        Docs menu
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Docs</SheetTitle>
        </SheetHeader>
        <SheetBody className="flex flex-col gap-6">
          {/* Effects are listed by family and presets by group, each a group that opens and closes. */}
          {nav.section === "motion" ? (
            <PresetNav
              groups={nav.groups}
              current={nav.current}
              onNavigate={() => setOpen(false)}
            />
          ) : nav.section === "effects" ? (
            <EffectNav
              groups={nav.groups}
              current={nav.current}
              onNavigate={() => setOpen(false)}
            />
          ) : (
            <ComponentNav {...nav} onNavigate={() => setOpen(false)} />
          )}
          <DocsSidebar tree={tree} releases={releases} onNavigate={() => setOpen(false)} />
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}
