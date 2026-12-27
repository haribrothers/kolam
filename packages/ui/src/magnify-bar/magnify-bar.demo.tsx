import { Icon } from "../icon";
import { MagnifyBar } from ".";

const apps = [
  { label: "Home", icon: <Icon name="home" />, active: true },
  { label: "Mail", icon: <Icon name="mail" />, badge: 3 },
  { label: "Calendar", icon: <Icon name="calendar" /> },
  { label: "Photos", icon: <Icon name="image" /> },
  { label: "Settings", icon: <Icon name="settings" /> },
];

export function MagnifyBarDemo() {
  return <MagnifyBar items={apps} />;
}
