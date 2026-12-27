// Sample content for a fictional product. Replace it with your own, or pass your own as props.
import type { IconName } from "../../src/icon";

export interface SidebarLink {
  label: string;
  href: string;
  icon: IconName;
  /** A number beside the label, such as open invoices. Over 999 it reads "1.2k". */
  count?: number;
}

export interface SidebarLinkGroup {
  /** The heading over the links, such as "Workspace". Leave it out for the first ones. */
  label?: string;
  items: SidebarLink[];
}

export interface SidebarBrand {
  name: string;
  /** A quiet line under the name, such as "Production". */
  note?: string;
  href: string;
}

export interface SidebarAccount {
  name: string;
  /** A quiet line under the name, such as "Admin". */
  role?: string;
  /** Their photo. Without one their initials show. */
  src?: string;
}

/** What the block shows when it gets no `groups` of its own. */
export const lumen = {
  brand: { name: "Lumen", href: "/" } as SidebarBrand,
  groups: [
    {
      items: [
        { label: "Overview", href: "/", icon: "home" },
        { label: "Reports", href: "/reports", icon: "chart-bar" },
        { label: "Customers", href: "/customers", icon: "user", count: 1240 },
        { label: "Invoices", href: "/invoices", icon: "file", count: 3 },
      ],
    },
    {
      label: "Workspace",
      items: [
        { label: "Integrations", href: "/integrations", icon: "link" },
        { label: "Settings", href: "/settings/appearance", icon: "settings" },
      ],
    },
  ] as SidebarLinkGroup[],
  currentPath: "/",
  title: "Overview",
  account: { name: "Ana Ribeiro", role: "Admin" } as SidebarAccount,
};
