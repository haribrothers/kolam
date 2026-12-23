import { Icon } from "../icon";
import { NavPill } from ".";

const pages = [
  { label: "Stays", href: "#stays", icon: <Icon name="home" /> },
  { label: "Journeys", href: "#journeys", icon: <Icon name="map-pin" /> },
  { label: "Kitchen", href: "#kitchen" },
  { label: "Journal", href: "#journal" },
];

export function NavPillDemo() {
  return <NavPill label="Main" links={pages} />;
}
