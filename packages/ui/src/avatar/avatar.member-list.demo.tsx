"use client";

import { Avatar } from ".";

const members = [
  { name: "Vikram Rao", email: "vikram@acme.example", role: "Owner", status: "online" },
  { name: "Meera Iyer", email: "meera@acme.example", role: "Editor", status: "online" },
  { name: "Ravi Shah", email: "ravi@acme.example", role: "Editor", status: "away" },
  { name: "Divya Menon", email: "divya@acme.example", role: "Viewer", status: "offline" },
] as const;

export function AvatarMemberListDemo() {
  return (
    <ul className="mx-auto flex w-full max-w-md flex-col rounded-card border border-border bg-surface">
      {members.map((member) => (
        <li
          key={member.email}
          className="flex items-center gap-3 border-border border-b p-3 last:border-b-0"
        >
          {/* With no photo the initials show; the status dot is read out with the name. */}
          <Avatar size="lg" name={member.name} status={member.status} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-sm">{member.name}</p>
            <p className="truncate text-muted-foreground text-xs">{member.email}</p>
          </div>
          <span className="shrink-0 text-muted-foreground text-sm">{member.role}</span>
        </li>
      ))}
    </ul>
  );
}
