"use client";

import { useState } from "react";
import { Button } from "../button";
import { Input } from "../input";
import { Label } from "../label";
import { Toaster, toast } from ".";

// Stands in for a request. An empty name is refused, to show the error.
const save = (name: string) =>
  new Promise<string>((resolve, reject) =>
    setTimeout(() => (name.trim() ? resolve(name.trim()) : reject(new Error("Empty name"))), 1500),
  );

export function ToastAsyncSaveDemo() {
  const [saving, setSaving] = useState(false);
  return (
    <form
      className="mx-auto flex w-full max-w-sm flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const name = String(new FormData(event.currentTarget).get("name"));
        setSaving(true);
        // One toast follows the request: loading, then success or error in the same place.
        toast
          .promise(save(name), {
            loading: "Saving workspace…",
            success: (saved) => `Workspace renamed to ${saved}`,
            error: "Couldn't save. Enter a name and try again.",
          })
          .catch(() => {})
          .finally(() => setSaving(false));
      }}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="toast-save-name">Workspace name</Label>
        <Input id="toast-save-name" name="name" defaultValue="Acme" />
      </div>
      <Button type="submit" disabled={saving} className="self-start">
        Save
      </Button>
      <Toaster />
    </form>
  );
}
