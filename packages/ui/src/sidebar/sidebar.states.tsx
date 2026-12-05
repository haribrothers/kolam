"use client";

import type { ReactNode } from "react";
import { ChartIcon, HomeIcon, InboxIcon, SettingsIcon, UsersIcon } from "../../demo/icons";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarInset,
  SidebarItem,
  type SidebarProps,
  SidebarProvider,
  SidebarSubItem,
} from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex h-96 overflow-hidden rounded-card border border-border">{children}</div>
    </section>
  );
}

/** The navigation drawn on the sheet: Workspace and Settings, with Reports open and current. */
function Navigation(props: Partial<SidebarProps> & { focus?: boolean; hover?: boolean }) {
  const { focus, hover, ...sidebar } = props;
  return (
    <Sidebar currentPath="/reports" {...sidebar}>
      <SidebarContent>
        <SidebarGroup label="Workspace">
          <SidebarItem href="/" icon={<HomeIcon />} data-state-hover={hover ? "" : undefined}>
            Home
          </SidebarItem>
          <SidebarItem href="/inbox" icon={<InboxIcon />} badge={4}>
            Inbox
          </SidebarItem>
          <SidebarItem
            href="/reports"
            icon={<ChartIcon />}
            data-state-focus={focus ? "" : undefined}
            subItems={
              <>
                <SidebarSubItem href="/reports/revenue">Revenue</SidebarSubItem>
                <SidebarSubItem href="/reports/retention">Retention</SidebarSubItem>
              </>
            }
          >
            Reports
          </SidebarItem>
        </SidebarGroup>
        <SidebarGroup label="Settings">
          <SidebarItem href="/members" icon={<UsersIcon />}>
            Members
          </SidebarItem>
          <SidebarItem href="/settings" icon={<SettingsIcon />}>
            Settings
          </SidebarItem>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

/** Every state on the Sidebar sheet: expanded, collapsed, item focus and hover, and the variants. */
export function SidebarStates() {
  return (
    <div className="grid max-w-5xl grid-cols-3 gap-4">
      <Panel label="expanded">
        <Navigation storageKey="kolam-sidebar-states-expanded" />
      </Panel>
      <Panel label="collapsed">
        <Navigation storageKey="kolam-sidebar-states-collapsed" defaultOpen={false} />
      </Panel>
      <Panel label="item focus">
        <Navigation storageKey="kolam-sidebar-states-focus" focus />
      </Panel>
      <Panel label="item hover">
        <Navigation storageKey="kolam-sidebar-states-hover" hover />
      </Panel>
      <Panel label="floating">
        <Navigation storageKey="kolam-sidebar-states-floating" variant="floating" />
      </Panel>
      <Panel label="inset">
        <SidebarProvider storageKey="kolam-sidebar-states-inset">
          <Navigation variant="inset" />
          <SidebarInset className="p-4 text-muted-foreground text-sm">Page</SidebarInset>
        </SidebarProvider>
      </Panel>
      <Panel label="group collapsed">
        <Sidebar storageKey="kolam-sidebar-states-group">
          <SidebarContent>
            <SidebarGroup label="Workspace">
              <SidebarItem href="/" icon={<HomeIcon />}>
                Home
              </SidebarItem>
            </SidebarGroup>
            <SidebarGroup label="Reports" collapsible defaultOpen={false}>
              <SidebarItem href="/reports" icon={<ChartIcon />}>
                Reports
              </SidebarItem>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
      </Panel>
    </div>
  );
}
