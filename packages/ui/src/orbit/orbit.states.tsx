import { Icon } from "../icon";
import { Orbit, type OrbitProps } from ".";

const tools = [
  { label: "Mail", icon: <Icon name="mail" />, href: "#mail" },
  { label: "Calendar", icon: <Icon name="calendar" />, href: "#calendar" },
  { label: "Files", icon: <Icon name="folder" />, href: "#files" },
  { label: "People", icon: <Icon name="users" />, href: "#people" },
  { label: "Search", icon: <Icon name="search" />, href: "#search" },
  { label: "Settings", icon: <Icon name="settings" />, href: "#settings" },
];

const states: readonly [string, Partial<OrbitProps>][] = [
  ["path: circle", {}],
  ["path: ellipse", { path: "ellipse", tilt: -14 }],
  ["path: sikku", { path: "sikku" }],
  ["path: lotus", { path: "lotus" }],
  ["rings: 2, square items", { rings: 2, itemShape: "square" }],
  ["a path of your own, no line", { path: "M0 0H40L20 34Z", showPath: false }],
];

/** The orbit on each path, on two rings and without its line, each standing still. */
export function OrbitStates() {
  return (
    <div data-reduced-motion="always" className="grid max-w-5xl grid-cols-3 gap-6">
      {states.map(([name, props]) => (
        <section key={name} className="flex min-w-0 flex-col gap-2">
          <p className="caption text-muted-foreground">{name}</p>
          <Orbit
            items={tools}
            label={name}
            radius={110}
            itemSize={44}
            center={<span className="size-10 rounded-full bg-primary" />}
            {...props}
          />
        </section>
      ))}
    </div>
  );
}
