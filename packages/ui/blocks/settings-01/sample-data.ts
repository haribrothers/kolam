// Sample content for a fictional product. Replace it with your own, or pass your own as props.
import type { IconName } from "../../src/icon";

export interface SettingsLink {
  label: string;
  href: string;
  icon?: IconName;
}

export interface SettingsLinkGroup {
  /** The heading over the links, such as "Account". */
  group?: string;
  items: SettingsLink[];
}

/** What the block shows for each prop it doesn't get. */
export const lumen = {
  product: "Lumen",
  backHref: "/",
  nav: [
    { items: [{ label: "Appearance", href: "/settings/appearance", icon: "palette" }] },
  ] as SettingsLinkGroup[],
  currentPath: "/settings/appearance",
};
