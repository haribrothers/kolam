"use client";

import {
  CopyIcon,
  FileIcon,
  FolderIcon,
  MoreIcon,
  PencilIcon,
  ShareIcon,
  TrashIcon,
} from "../../demo/icons";
import { Button } from "../button";
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSub } from ".";

const files = [
  { name: "Brand guidelines.pdf", detail: "Edited 2 hours ago" },
  { name: "Launch plan.docx", detail: "Edited yesterday" },
  { name: "Team photo.png", detail: "Edited last week" },
];

export function DropdownMenuRowActionsDemo() {
  return (
    <ul className="mx-auto flex w-full max-w-md flex-col rounded-card border border-border bg-surface">
      {files.map((file) => (
        <li
          key={file.name}
          className="flex items-center gap-3 border-border border-b p-3 last:border-b-0 [&>svg]:size-icon-md [&>svg]:shrink-0 [&>svg]:text-muted-foreground"
        >
          <FileIcon />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-sm">{file.name}</p>
            <p className="text-muted-foreground text-xs">{file.detail}</p>
          </div>
          {/* Each row's trigger names its file, so screen readers can tell the menus apart. */}
          <DropdownMenu
            align="end"
            trigger={
              <Button variant="ghost" size="icon" aria-label={`Actions for ${file.name}`}>
                <MoreIcon />
              </Button>
            }
          >
            <DropdownMenuItem icon={<PencilIcon />} shortcut="F2">
              Rename
            </DropdownMenuItem>
            <DropdownMenuItem icon={<CopyIcon />} shortcut="Mod+D">
              Duplicate
            </DropdownMenuItem>
            <DropdownMenuItem icon={<ShareIcon />}>Share</DropdownMenuItem>
            <DropdownMenuSub label="Move to" icon={<FolderIcon />}>
              <DropdownMenuItem>Marketing</DropdownMenuItem>
              <DropdownMenuItem>Design</DropdownMenuItem>
              <DropdownMenuItem>Archive</DropdownMenuItem>
            </DropdownMenuSub>
            <DropdownMenuSeparator />
            {/* The destructive item comes last, after a separator, away from the everyday ones. */}
            <DropdownMenuItem icon={<TrashIcon />} shortcut="Backspace" variant="destructive">
              Delete
            </DropdownMenuItem>
          </DropdownMenu>
        </li>
      ))}
    </ul>
  );
}
