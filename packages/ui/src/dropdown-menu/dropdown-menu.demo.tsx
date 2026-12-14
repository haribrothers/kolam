"use client";

import { useState } from "react";
import {
  ArchiveIcon,
  CopyIcon,
  FolderIcon,
  MoreIcon,
  PencilIcon,
  ShareIcon,
  TrashIcon,
} from "../../demo/icons";
import { Button } from "../button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuGroup,
  DropdownMenuItem,
  type DropdownMenuProps,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
} from ".";

const columns = ["Name", "Owner", "Status", "Updated"] as const;

export function DropdownMenuDemo(preview: Partial<DropdownMenuProps>) {
  const [action, setAction] = useState<string | null>(null);
  const [shown, setShown] = useState<Record<string, boolean>>({
    Name: true,
    Owner: true,
    Status: false,
    Updated: true,
  });
  const [sort, setSort] = useState("updated");
  // Base UI items take onClick and Radix items take onSelect; the demo runs under both.
  const run = (name: string) => ({
    onClick: () => setAction(name),
    onSelect: () => setAction(name),
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <DropdownMenu
          trigger={
            <Button variant="ghost" size="icon" aria-label="Project actions">
              <MoreIcon />
            </Button>
          }
        >
          <DropdownMenuGroup label="Project">
            <DropdownMenuItem icon={<PencilIcon />} shortcut="F2" {...run("Rename")}>
              Rename
            </DropdownMenuItem>
            <DropdownMenuItem icon={<CopyIcon />} shortcut="Mod+D" {...run("Duplicate")}>
              Duplicate
            </DropdownMenuItem>
            <DropdownMenuSub label="Move to" icon={<FolderIcon />}>
              <DropdownMenuItem {...run("Move to Inbox")}>Inbox</DropdownMenuItem>
              <DropdownMenuItem {...run("Move to Archive")}>Archive</DropdownMenuItem>
              <DropdownMenuItem {...run("Move to Drafts")}>Drafts</DropdownMenuItem>
            </DropdownMenuSub>
            <DropdownMenuItem icon={<ArchiveIcon />} disabled>
              Archive
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            icon={<TrashIcon />}
            shortcut="Backspace"
            variant="destructive"
            {...run("Delete")}
          >
            Delete
          </DropdownMenuItem>
        </DropdownMenu>

        <DropdownMenu trigger={<Button variant="outline">Columns</Button>} {...preview}>
          <DropdownMenuGroup label="Columns">
            {columns.map((column) => (
              <DropdownMenuCheckboxItem
                key={column}
                checked={shown[column]}
                onCheckedChange={(checked) => setShown((s) => ({ ...s, [column]: checked }))}
              >
                {column}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuRadioGroup label="Sort by" value={sort} onValueChange={setSort}>
            <DropdownMenuRadioItem value="name">Name</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="updated">Last updated</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenu>

        <DropdownMenu
          align="end"
          trigger={
            <Button variant="outline" startIcon={<ShareIcon />}>
              Share
            </Button>
          }
        >
          <DropdownMenuItem href="#copy-link">Copy link</DropdownMenuItem>
          <DropdownMenuItem href="#email">Email</DropdownMenuItem>
        </DropdownMenu>
      </div>
      <p role="status" className="text-muted-foreground text-sm">
        {action ? `Last action: ${action}` : null}
      </p>
      <p className="text-muted-foreground text-sm">
        {`Showing ${columns.filter((c) => shown[c]).join(", ")}, sorted by ${sort === "name" ? "name" : "last updated"}`}
      </p>
    </div>
  );
}
