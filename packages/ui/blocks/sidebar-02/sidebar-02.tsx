"use client";

import { type ReactNode, useState } from "react";
import { Avatar } from "../../src/avatar";
import { Icon } from "../../src/icon";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "../../src/sidebar";
import { Tooltip } from "../../src/tooltip";
import {
  lumen,
  type SidebarAccount,
  type SidebarBrand,
  type SidebarLink,
  type SidebarLinkGroup,
} from "./sample-data";

export interface Sidebar02Props {
  /** The links, in groups. Without them the block shows its sample content. */
  groups?: SidebarLinkGroup[];
  /** The product at the top of the sidebar, linking to its first page. */
  brand?: SidebarBrand;
  /** The address of the page being shown: its link is marked as the current one. */
  currentPath?: string;
  /** The page's heading, in a bar over it. Leave it out for a page with a header of its own. */
  title?: string;
  /** Who is signed in: at the end of the page's bar, or at the foot of the sidebar without one. */
  account?: SidebarAccount;
  /**
   * Whether it starts expanded. On the server pass what its cookie says, so the first paint is
   * already right: `cookies.get("kolam-sidebar-state")?.value !== "collapsed"`.
   */
  defaultOpen?: boolean;
  /** The cookie that keeps it collapsed for the next visit. */
  storageKey?: string;
  className?: string;
  /** The page beside the sidebar. */
  children?: ReactNode;
}

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

/** "3", "999", and "1.2k" over that. */
export const compactCount = (count: number) =>
  count > 999 ? compact.format(count).toLowerCase() : String(count);

/**
 * An app's frame: a sidebar that collapses to icons with its button or Cmd/Ctrl + B and remembers
 * it, and the page beside it. Under 640 px the sidebar is a sheet that "Open navigation" opens. On
 * its own it shows sample content; give it `groups` and it shows only what you pass. It is as tall
 * as the window, or as `--shell-height` when you set it around the block.
 */
export function Sidebar02({
  className,
  children,
  defaultOpen,
  storageKey,
  ...props
}: Sidebar02Props) {
  const sample = props.groups === undefined;
  const { brand, groups, currentPath, title, account } = sample
    ? { ...lumen, ...props, groups: lumen.groups }
    : { ...props, groups: props.groups ?? [] };
  return (
    <SidebarProvider
      data-slot="sidebar-02"
      defaultOpen={defaultOpen}
      storageKey={storageKey}
      className={`min-h-(--shell-height,100svh) bg-background text-foreground ${className ?? ""}`}
    >
      <Sidebar currentPath={currentPath} className="sticky top-0 h-(--shell-height,100svh)">
        {brand ? (
          <SidebarHeader>
            <Brand brand={brand} />
          </SidebarHeader>
        ) : null}
        <SidebarContent>
          {groups.map((group) =>
            group.label ? (
              <SidebarGroup key={group.label} label={group.label}>
                <Links links={group.items} />
              </SidebarGroup>
            ) : (
              <ul key={group.items[0]?.href} className="flex flex-col gap-0.5">
                <Links links={group.items} />
              </ul>
            ),
          )}
        </SidebarContent>
        <SidebarFooter>
          <CollapseButton />
          {account && !title ? <Account account={account} /> : null}
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header
          className={`flex h-14 shrink-0 items-center gap-2 border-border border-b px-4 sm:px-5 ${title ? "" : "sm:hidden"}`}
        >
          <SidebarTrigger aria-label="Open navigation" className="-ms-1.5 sm:hidden" />
          {title ? (
            <h1 className="min-w-0 flex-1 truncate font-semibold text-base">{title}</h1>
          ) : (
            <span className="min-w-0 flex-1 truncate font-semibold text-sm">{brand?.name}</span>
          )}
          {account && title ? <Avatar name={account.name} src={account.src} /> : null}
        </header>
        {children ?? (sample ? <SamplePage /> : null)}
      </SidebarInset>
    </SidebarProvider>
  );
}

/** The logo and name; collapsed, only the logo shows. */
function Brand({ brand }: { brand: SidebarBrand }) {
  return (
    <a
      href={brand.href}
      className="flex min-h-10 items-center gap-2.5 rounded-control px-1.5 text-foreground no-underline outline-none focus-visible:shadow-focus-ring"
    >
      <span aria-hidden="true" className="size-7 shrink-0 rounded-control bg-primary" />
      <span className="flex min-w-0 flex-col leading-tight group-data-[collapsible=icon]/sidebar:sr-only">
        <span className="truncate font-semibold text-sm">{brand.name}</span>
        {brand.note ? (
          <span className="truncate text-muted-foreground text-xs">{brand.note}</span>
        ) : null}
      </span>
    </a>
  );
}

function Links({ links }: { links: SidebarLink[] }) {
  return links.map((link) => (
    <SidebarItem
      key={link.href}
      href={link.href}
      icon={<Icon name={link.icon} />}
      badge={link.count === undefined ? undefined : compactCount(link.count)}
    >
      {link.label}
    </SidebarItem>
  ));
}

/** Collapses the sidebar and, once it is, expands it. The sheet on a phone has no use for it. */
function CollapseButton() {
  const { open, isMobile } = useSidebar();
  const [hint, setHint] = useState(false);
  if (isMobile) return null;
  const name = open ? "Collapse" : "Expand";
  return (
    <Tooltip
      content={name}
      side="right"
      delay={300}
      // Like the links, it says its name in a tooltip only while the name itself is hidden.
      open={!open && hint}
      onOpenChange={setHint}
    >
      <SidebarTrigger
        aria-label={name}
        className="w-full! justify-start! gap-2 px-2 text-muted-foreground! text-sm hover:text-foreground! group-data-[collapsible=icon]/sidebar:justify-center!"
      >
        <Icon name="panel-left" />
        <span className="group-data-[collapsible=icon]/sidebar:sr-only">{name}</span>
      </SidebarTrigger>
    </Tooltip>
  );
}

function Account({ account }: { account: SidebarAccount }) {
  return (
    <div className="flex items-center gap-2.5 px-1">
      <Avatar name={account.name} src={account.src} />
      <span className="flex min-w-0 flex-col leading-tight group-data-[collapsible=icon]/sidebar:sr-only">
        <span className="truncate font-medium text-sm">{account.name}</span>
        {account.role ? (
          <span className="truncate text-muted-foreground text-xs">{account.role}</span>
        ) : null}
      </span>
    </div>
  );
}

/** Where your page goes. */
function SamplePage() {
  const box = "rounded-card border border-input border-dashed";
  return (
    <div aria-hidden="true" className="grid flex-1 auto-rows-min grid-cols-2 gap-3 p-4 sm:p-5">
      <div className={`h-22 ${box}`} />
      <div className={`h-22 ${box}`} />
      <div className={`col-span-2 h-100 ${box}`} />
    </div>
  );
}
