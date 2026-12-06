"use client";

import { Avatar } from ".";

const access = [
  { name: "Design team", detail: "6 members", team: true },
  { name: "Marketing team", detail: "11 members", team: true },
  { name: "Vikram Rao", detail: "vikram@acme.example", team: false },
  { name: "Meera Iyer", detail: "meera@acme.example", team: false },
];

export function AvatarTeamsAndPeopleDemo() {
  return (
    <section aria-labelledby="avatar-access-title" className="mx-auto w-full max-w-sm">
      <h2 id="avatar-access-title" className="font-medium text-sm">
        Who has access
      </h2>
      <ul className="mt-3 flex flex-col gap-3">
        {access.map((entry) => (
          <li key={entry.name} className="flex items-center gap-3">
            {/* Square avatars are teams and round ones are people, so a mixed list reads at a glance. */}
            <Avatar size="lg" name={entry.name} shape={entry.team ? "square" : "circle"} />
            <div className="min-w-0">
              <p className="truncate font-medium text-sm">{entry.name}</p>
              <p className="truncate text-muted-foreground text-xs">{entry.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
