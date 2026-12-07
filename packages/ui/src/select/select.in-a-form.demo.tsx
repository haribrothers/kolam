"use client";

import { useState } from "react";
import { Button } from "../button";
import { Input } from "../input";
import { Label } from "../label";
import { Select, SelectItem } from ".";

export function SelectInAFormDemo() {
  const [invited, setInvited] = useState<string | null>(null);
  return (
    <form
      className="mx-auto flex w-full max-w-sm flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setInvited(`Invited ${data.get("email")} as ${data.get("role")}`);
      }}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="select-form-email">Email</Label>
        <Input
          id="select-form-email"
          name="email"
          type="email"
          required
          defaultValue="meera@acme.example"
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="select-form-role">Role</Label>
        {/* A required select with a name blocks the submit and shows its message until one is chosen. */}
        <Select
          id="select-form-role"
          name="role"
          required
          placeholder="Choose a role"
          errorMessage="Choose a role for this person"
        >
          <SelectItem value="viewer" description="Can read and comment">
            Viewer
          </SelectItem>
          <SelectItem value="editor" description="Can change pages and themes">
            Editor
          </SelectItem>
          <SelectItem value="admin" description="Can manage members and settings">
            Admin
          </SelectItem>
        </Select>
      </div>
      <Button type="submit" className="self-start">
        Send invite
      </Button>
      <p role="status" className="text-muted-foreground text-sm">
        {invited}
      </p>
    </form>
  );
}
