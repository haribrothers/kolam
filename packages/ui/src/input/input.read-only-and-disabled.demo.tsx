"use client";

import { Label } from "../label";
import { Input } from ".";

export function InputReadOnlyAndDisabledDemo() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="input-settings-name">Display name</Label>
        <Input id="input-settings-name" defaultValue="Vikram Rao" />
      </div>
      {/* Read-only text can still be selected and copied; a disabled field can't be focused. */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="input-settings-id">Workspace ID</Label>
        <Input
          id="input-settings-id"
          readOnly
          defaultValue="acme-7c1"
          aria-describedby="input-settings-id-hint"
        />
        <p id="input-settings-id-hint" className="text-muted-foreground text-xs">
          Use this ID when you contact support.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="input-settings-email" disabled>
          Email
        </Label>
        <Input
          id="input-settings-email"
          type="email"
          disabled
          defaultValue="vikram@acme.example"
          aria-describedby="input-settings-email-hint"
        />
        <p id="input-settings-email-hint" className="text-muted-foreground text-xs">
          Managed by your organisation.
        </p>
      </div>
    </div>
  );
}
