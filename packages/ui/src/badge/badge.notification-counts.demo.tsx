"use client";

import { ArchiveIcon, FileIcon, InboxIcon, StarIcon } from "../../demo/icons";
import { Badge } from ".";

const folders = [
  { name: "Inbox", icon: <InboxIcon />, unread: 12 },
  { name: "Starred", icon: <StarIcon />, unread: 3 },
  { name: "Drafts", icon: <FileIcon />, unread: 0 },
  { name: "Archive", icon: <ArchiveIcon />, unread: 0 },
];

export function BadgeNotificationCountsDemo() {
  return (
    <nav aria-label="Mail folders" className="mx-auto flex w-full max-w-xs flex-col gap-1">
      {folders.map((folder, index) => (
        <a
          key={folder.name}
          href={`#${folder.name.toLowerCase()}`}
          aria-current={index === 0 ? "page" : undefined}
          className="flex min-h-touch-min items-center gap-3 rounded-control px-3 text-sm outline-none hover:bg-hover focus-visible:shadow-focus-ring aria-[current=page]:bg-muted aria-[current=page]:font-medium [&_svg]:size-icon-md"
        >
          {folder.icon}
          <span className="flex-1">{folder.name}</span>
          {/* A count of zero shows no badge; the hidden text says what the number counts. */}
          {folder.unread > 0 ? (
            <Badge size="sm" variant={index === 0 ? "default" : "secondary"}>
              {folder.unread}
              <span className="sr-only"> unread</span>
            </Badge>
          ) : null}
        </a>
      ))}
    </nav>
  );
}
