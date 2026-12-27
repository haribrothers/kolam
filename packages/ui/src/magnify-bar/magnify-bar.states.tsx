import type { ReactNode } from "react";
import { Icon } from "../icon";
import { MagnifyBar } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

const apps = [
  { label: "Home", icon: <Icon name="home" />, active: true },
  { label: "Mail", icon: <Icon name="mail" />, badge: 3 },
  { label: "Photos", icon: <Icon name="image" />, color: "accent" },
  { label: "Settings", icon: <Icon name="settings" />, color: "chart-2" },
];
const chapters = ["Rooms", "Kitchen", "Garden"].map((label, i) => ({
  label,
  href: `#${label.toLowerCase()}`,
  active: i === 1,
}));

/** The magnify bar both ways round, and as a list of links. */
export function MagnifyBarStates() {
  return (
    <div className="flex max-w-3xl flex-wrap gap-10">
      <Panel label="horizontal, with a badge, an open app and colours">
        <MagnifyBar items={apps} />
      </Panel>
      <Panel label="vertical">
        <MagnifyBar label="Apps, upright" orientation="vertical" items={apps} />
      </Panel>
      <Panel label="without icons">
        <MagnifyBar label="Chapters" items={chapters} />
      </Panel>
      <Panel label="without icons, numbered">
        <MagnifyBar label="Chapters, numbered" items={chapters} showIndex />
      </Panel>
    </div>
  );
}
