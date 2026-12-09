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
import { MenuIcon } from "@/components/site/icons";
import { ComponentNav, type ComponentNavProps } from "./component-nav";

/** The width from which the component menu sits beside the page instead of in this sheet. */
const wideQuery = "(min-width: 1024px)";

/**
 * Below 1024 px a component or effect page's menu opens from this button as a sheet from the left:
 * the section's pages and its "All" link, then the rest of the docs.
 */
export function ComponentMenu({
  nav,
  tree,
  releases,
}: {
  nav: ComponentNavProps;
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
          <ComponentNav {...nav} onNavigate={() => setOpen(false)} />
          <DocsSidebar tree={tree} releases={releases} onNavigate={() => setOpen(false)} />
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}
