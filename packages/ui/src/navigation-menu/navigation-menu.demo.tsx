"use client";

import { FolderIcon, GridIcon, SidebarIcon, SunIcon } from "../../demo/icons";
import {
  NavigationMenu,
  type NavigationMenuItem,
  NavigationMenuLink,
  type NavigationMenuProps,
} from ".";

export const siteItems: NavigationMenuItem[] = [
  {
    label: "Products",
    content: (
      <>
        <NavigationMenuLink
          href="#components"
          icon={<GridIcon />}
          title="Components"
          description="98 building blocks"
        />
        <NavigationMenuLink
          href="#blocks"
          icon={<SidebarIcon />}
          title="Blocks"
          description="Ready-made sections"
        />
        <NavigationMenuLink
          href="#templates"
          icon={<FolderIcon />}
          title="Templates"
          description="Full apps to start from"
        />
        <NavigationMenuLink
          href="#studio"
          icon={<SunIcon />}
          title="Studio"
          description="Design your theme"
        />
      </>
    ),
  },
  {
    label: "Resources",
    content: (
      <>
        <NavigationMenuLink href="#guides" title="Guides" description="Step-by-step walkthroughs" />
        <NavigationMenuLink href="#changelog" title="Changelog" description="What's new" />
      </>
    ),
  },
  { label: "Docs", href: "#docs" },
  { label: "Pricing", href: "#pricing" },
];

export function NavigationMenuDemo(preview: Partial<NavigationMenuProps>) {
  return (
    <div className="flex min-h-80 flex-col gap-4">
      <header className="flex items-center gap-4 border-border border-b pb-3">
        <span className="font-semibold">kolam</span>
        <NavigationMenu items={siteItems} {...preview} />
      </header>
    </div>
  );
}
