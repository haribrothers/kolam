// The app's pages and who is signed in, for a fictional product. Change them here; both sidebars
// read them.
import type { SettingsLink, SettingsLinkGroup } from "../../../blocks/settings-01/sample-data";
import type {
  SidebarAccount,
  SidebarBrand,
  SidebarLink,
  SidebarLinkGroup,
} from "../../../blocks/sidebar-02/sample-data";

export const brand: SidebarBrand = { name: "Lumen", note: "Production", href: "/" };

export const account: SidebarAccount = { name: "Ana Ribeiro", role: "Admin" };

/** The pages that wait for you to build them. */
const upcoming: SidebarLink[] = [
  { label: "Reports", href: "/reports", icon: "chart-bar" },
  { label: "Customers", href: "/customers", icon: "user" },
  { label: "Revenue", href: "/revenue", icon: "credit-card" },
  { label: "Invoices", href: "/invoices", icon: "file" },
];

export const appNav: SidebarLinkGroup[] = [
  {
    items: [
      { label: "Overview", href: "/", icon: "home" },
      ...upcoming,
      { label: "Settings", href: "/settings/appearance", icon: "settings" },
    ],
  },
];

/** The settings sidebar. Add a page's link here and its content to the settings route. */
export const settingsNav: SettingsLinkGroup[] = [
  {
    group: "Account",
    items: [
      { label: "Profile", href: "/settings/profile", icon: "user" },
      { label: "Notifications", href: "/settings/notifications", icon: "bell" },
      { label: "Appearance", href: "/settings/appearance", icon: "palette" },
      { label: "Security", href: "/settings/security", icon: "lock" },
    ],
  },
];

/** The last part of an address: "profile" of `/settings/profile`. */
const slugOf = ({ href }: { href: string }) => href.slice(href.lastIndexOf("/") + 1);

/** The addresses under `/` that show a page to fill in, such as "reports". */
export const upcomingSlugs: string[] = upcoming.map(slugOf);

/** The page of the app an address such as "reports" names, if it is one to fill in. */
export const findUpcoming = (slug: string | undefined): SidebarLink | undefined =>
  upcoming.find((page) => slugOf(page) === slug);

const settingsPages: SettingsLink[] = settingsNav.flatMap((group) => group.items);

/** The addresses under `/settings/`, such as "profile". */
export const settingsSlugs: string[] = settingsPages.map(slugOf);

/** The settings page an address such as "profile" names. */
export const findSettingsPage = (slug: string | undefined): SettingsLink | undefined =>
  settingsPages.find((page) => slugOf(page) === slug);

/** The same groups with each link's full address, for an app that isn't at the top of its site. */
export const withAddresses = <Group extends { items: { href: string }[] }>(
  groups: readonly Group[],
  address: (path: string) => string,
): Group[] =>
  groups.map((group) => ({
    ...group,
    items: group.items.map((item) => ({ ...item, href: address(item.href) })),
  }));
