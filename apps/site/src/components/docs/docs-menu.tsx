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
import { MenuIcon } from "@/components/site/icons";
import { DocsSidebar, type DocsSidebarProps } from "./docs-sidebar";

/** The width from which the sidebar sits beside the page instead of in this menu. */
const wideQuery = "(min-width: 1024px)";

/** Below 1024 px the docs sidebar opens from this button as a sheet. */
export function DocsMenu({ tree, releases }: Omit<DocsSidebarProps, "onNavigate">) {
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
        <SheetBody>
          <DocsSidebar tree={tree} releases={releases} onNavigate={() => setOpen(false)} />
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}
