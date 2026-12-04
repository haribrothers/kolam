import type { ReactNode } from "react";
import { Avatar, AvatarGroup } from ".";
import { samplePhoto } from "./avatar.demo";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </section>
  );
}

/** Every state on the Avatar sheet: sizes, photo, initials, icon, square, status and group. */
export function AvatarStates() {
  return (
    <div className="grid max-w-4xl grid-cols-3 gap-4">
      <Panel label="sizes">
        <Avatar size="xs" name="Meera Iyer" />
        <Avatar size="sm" name="Meera Iyer" />
        <Avatar size="md" name="Meera Iyer" />
        <Avatar size="lg" name="Meera Iyer" />
        <Avatar size="xl" name="Meera Iyer" />
      </Panel>
      <Panel label="image, initials, icon">
        <Avatar size="lg" src={samplePhoto} name="Asha Kumar" />
        <Avatar size="lg" name="Asha Kumar" />
        <Avatar size="lg" />
      </Panel>
      <Panel label="status">
        <Avatar size="lg" name="Asha Kumar" status="online" />
        <Avatar size="lg" name="Ravi Shah" status="away" />
        <Avatar size="lg" name="Divya Menon" status="offline" />
      </Panel>
      <Panel label="group">
        <AvatarGroup max={3}>
          <Avatar name="Asha Kumar" />
          <Avatar name="Ravi Shah" />
          <Avatar name="Divya Menon" />
          <Avatar name="Meera Iyer" />
          <Avatar name="Kiran Rao" />
          <Avatar name="Sana Ali" />
        </AvatarGroup>
      </Panel>
      <Panel label="square (teams)">
        <Avatar size="lg" shape="square" name="Design Team" />
        <Avatar size="lg" shape="square" name="Billing" />
      </Panel>
    </div>
  );
}
