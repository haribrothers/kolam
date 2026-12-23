import { Icon } from "../icon";
import { Orbit } from ".";

const tools = [
  { label: "Mail", icon: <Icon name="mail" />, href: "#mail" },
  { label: "Calendar", icon: <Icon name="calendar" />, href: "#calendar" },
  { label: "Files", icon: <Icon name="folder" />, href: "#files" },
  { label: "People", icon: <Icon name="users" />, href: "#people" },
  { label: "Search", icon: <Icon name="search" />, href: "#search" },
  { label: "Settings", icon: <Icon name="settings" />, href: "#settings" },
];

export function OrbitDemo() {
  return (
    <Orbit
      items={tools}
      label="Works with"
      center={
        <span className="grid size-20 place-items-center rounded-full bg-primary font-semibold text-lg text-primary-foreground">
          Teak
        </span>
      }
    />
  );
}
