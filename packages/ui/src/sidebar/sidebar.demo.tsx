"use client";

import { type MouseEvent, type ReactNode, useState } from "react";
import {
  ChartIcon,
  FileIcon,
  HomeIcon,
  InboxIcon,
  SettingsIcon,
  UsersIcon,
} from "../../demo/icons";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarItem,
  type SidebarProps,
  SidebarProvider,
  SidebarRail,
  SidebarSubItem,
  SidebarTrigger,
} from ".";

const titles: Record<string, string> = {
  "/": "Home",
  "/inbox": "Inbox",
  "/reports": "Dashboards",
  "/reports/revenue": "Revenue",
  "/reports/retention": "Retention",
  "/reports/exports": "Exports",
  "/members": "Members",
  "/settings": "Settings",
};

export function SidebarDemo(preview: Partial<SidebarProps>) {
  const [path, setPath] = useState("/inbox");
  // The demo stays on one page: links change the current path instead of navigating.
  const go = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    setPath(event.currentTarget.getAttribute("href") ?? "/");
  };
  const link = (href: string, label: ReactNode, extra?: object) => ({
    href,
    onClick: go,
    children: label,
    ...extra,
  });

  return (
    <SidebarProvider className="h-140 overflow-hidden rounded-card border border-border">
      <Sidebar currentPath={path} {...preview}>
        <SidebarHeader>
          <p className="px-2 py-1 font-semibold text-sm group-data-[collapsible=icon]/sidebar:sr-only">
            Acme
          </p>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup label="Workspace">
            <SidebarItem icon={<HomeIcon />} {...link("/", "Home")} />
            <SidebarItem icon={<InboxIcon />} badge={4} {...link("/inbox", "Inbox")} />
          </SidebarGroup>
          <SidebarGroup label="Reports" collapsible>
            <SidebarItem
              icon={<ChartIcon />}
              {...link("/reports", "Dashboards")}
              subItems={
                <>
                  <SidebarSubItem href="/reports/revenue" onClick={go}>
                    Revenue
                  </SidebarSubItem>
                  <SidebarSubItem href="/reports/retention" onClick={go}>
                    Retention
                  </SidebarSubItem>
                </>
              }
            />
            <SidebarItem icon={<FileIcon />} {...link("/reports/exports", "Exports")} />
          </SidebarGroup>
          <SidebarGroup label="Settings">
            <SidebarItem icon={<UsersIcon />} {...link("/members", "Members")} />
            <SidebarItem icon={<SettingsIcon />} {...link("/settings", "Settings")} />
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <p className="px-2 text-muted-foreground text-xs group-data-[collapsible=icon]/sidebar:sr-only">
            Free plan
          </p>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>
      <SidebarInset>
        <header className="flex h-12 items-center gap-2 border-border border-b px-3">
          <SidebarTrigger />
          <h2 className="font-medium text-sm">{titles[path] ?? "Page"}</h2>
        </header>
        <div className="flex flex-col gap-2 p-4">
          <label className="flex max-w-80 flex-col gap-1 text-sm">
            Note
            <input
              className="h-control rounded-control border border-input bg-surface px-3"
              defaultValue="Cmd/Ctrl + B is ignored while typing here"
            />
          </label>
          <p className="text-muted-foreground text-sm">
            Press Cmd/Ctrl + B to collapse or expand the sidebar.
          </p>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
