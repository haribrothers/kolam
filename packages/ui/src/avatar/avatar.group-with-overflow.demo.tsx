"use client";

import { Button } from "../button";
import { Avatar, AvatarGroup } from ".";

const people = [
  "Vikram Rao",
  "Meera Iyer",
  "Ravi Shah",
  "Divya Menon",
  "Asha Kumar",
  "Kiran Rao",
  "Sana Ali",
];

export function AvatarGroupWithOverflowDemo() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-wrap items-center justify-between gap-4 rounded-card border border-border bg-surface p-4">
      <div className="min-w-0">
        <h2 className="font-medium">Website refresh</h2>
        <p className="text-muted-foreground text-sm">{`Shared with ${people.length} people`}</p>
      </div>
      <div className="flex items-center gap-3">
        {/* The group shows the first four and counts the rest as "+3". */}
        <AvatarGroup max={4} size="md">
          {people.map((name) => (
            <Avatar key={name} name={name} />
          ))}
        </AvatarGroup>
        <Button variant="outline" size="sm">
          Share
        </Button>
      </div>
    </div>
  );
}
