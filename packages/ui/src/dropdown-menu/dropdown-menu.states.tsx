"use client";

import { type ReactNode, useState } from "react";
import {
  ArchiveIcon,
  CopyIcon,
  FolderIcon,
  MoreIcon,
  PencilIcon,
  TrashIcon,
} from "../../demo/icons";
import { Button } from "../button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
} from ".";

function Panel({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <section
      className={
        wide
          ? "col-span-2 flex flex-col gap-3 rounded-card border border-border p-4"
          : "flex flex-col gap-3 rounded-card border border-border p-4"
      }
    >
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

/** Renders the open menu inside the panel, so it takes the panel's look and shows in captures. */
function Inline({ children }: { children: (container: HTMLElement) => ReactNode }) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <div className="relative min-h-64">
      {container ? children(container) : null}
      <div ref={setContainer} />
    </div>
  );
}

/** Every state on the Dropdown menu sheet: open with icons and shortcuts, checkable items, submenu. */
export function DropdownMenuStates() {
  return (
    <div className="grid max-w-5xl grid-cols-4 gap-4">
      <Panel label="open" wide>
        <Inline>
          {(container) => (
            <DropdownMenu
              defaultOpen
              container={container}
              trigger={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Project actions"
                  data-state-focus=""
                >
                  <MoreIcon />
                </Button>
              }
            >
              <DropdownMenuGroup label="Project">
                <DropdownMenuItem icon={<PencilIcon />} shortcut="F2">
                  Rename
                </DropdownMenuItem>
                <DropdownMenuItem icon={<CopyIcon />} shortcut="Mod+D">
                  Duplicate
                </DropdownMenuItem>
                <DropdownMenuSub label="Move to" icon={<FolderIcon />}>
                  <DropdownMenuItem>Inbox</DropdownMenuItem>
                </DropdownMenuSub>
                <DropdownMenuItem icon={<ArchiveIcon />} disabled>
                  Archive
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem icon={<TrashIcon />} shortcut="Backspace" variant="destructive">
                Delete
              </DropdownMenuItem>
            </DropdownMenu>
          )}
        </Inline>
      </Panel>
      <Panel label="checkable items">
        <Inline>
          {(container) => (
            <DropdownMenu
              defaultOpen
              container={container}
              trigger={<Button variant="outline">Columns</Button>}
            >
              <DropdownMenuGroup label="Columns">
                <DropdownMenuCheckboxItem defaultChecked>Name</DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem defaultChecked>Owner</DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem>Status</DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem defaultChecked>Updated</DropdownMenuCheckboxItem>
              </DropdownMenuGroup>
            </DropdownMenu>
          )}
        </Inline>
      </Panel>
      <Panel label="submenu">
        <Inline>
          {(container) => (
            <DropdownMenu
              defaultOpen
              container={container}
              trigger={<Button variant="outline">Actions</Button>}
            >
              <DropdownMenuSub label="Move to" defaultOpen>
                <DropdownMenuItem>Inbox</DropdownMenuItem>
                <DropdownMenuItem>Archive</DropdownMenuItem>
                <DropdownMenuItem>Drafts</DropdownMenuItem>
              </DropdownMenuSub>
              <DropdownMenuItem>Share</DropdownMenuItem>
            </DropdownMenu>
          )}
        </Inline>
      </Panel>
    </div>
  );
}
