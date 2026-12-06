"use client";

import { MoreIcon } from "../../demo/icons";
import { Avatar } from "../avatar";
import { Badge } from "../badge";
import { Button } from "../button";
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator } from "../dropdown-menu";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from ".";

const members = [
  { name: "Vikram Rao", email: "vikram@acme.example", role: "Owner", status: "Active" },
  { name: "Meera Iyer", email: "meera@acme.example", role: "Editor", status: "Active" },
  { name: "Ravi Shah", email: "ravi@acme.example", role: "Viewer", status: "Invited" },
  { name: "Divya Menon", email: "divya@acme.example", role: "Editor", status: "Suspended" },
] as const;

const tones = { Active: "success", Invited: "info", Suspended: "danger" } as const;

export function TableStatusAndActionsDemo() {
  return (
    <Table>
      <TableCaption className="sr-only">Members of Acme</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Member</TableHead>
          {/* The role is the least needed column, so it gives way on phones. */}
          <TableHead className="hidden sm:table-cell">Role</TableHead>
          <TableHead>Status</TableHead>
          {/* The actions column still needs a heading; it is only hidden from view. */}
          <TableHead className="w-12">
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {members.map((member) => (
          <TableRow key={member.email}>
            <TableCell>
              <div className="flex items-center gap-3 py-1">
                <Avatar size="md" name={member.name} />
                <div className="min-w-0">
                  <p className="font-medium">{member.name}</p>
                  <p className="text-muted-foreground text-xs">{member.email}</p>
                </div>
              </div>
            </TableCell>
            <TableCell className="hidden sm:table-cell">{member.role}</TableCell>
            <TableCell>
              <Badge variant={tones[member.status]} dot>
                {member.status}
              </Badge>
            </TableCell>
            <TableCell>
              <DropdownMenu
                align="end"
                trigger={
                  <Button variant="ghost" size="icon" aria-label={`Actions for ${member.name}`}>
                    <MoreIcon />
                  </Button>
                }
              >
                <DropdownMenuItem>Change role</DropdownMenuItem>
                <DropdownMenuItem>
                  {member.status === "Invited" ? "Resend invite" : "Reset password"}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" disabled={member.role === "Owner"}>
                  Remove from Acme
                </DropdownMenuItem>
              </DropdownMenu>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
