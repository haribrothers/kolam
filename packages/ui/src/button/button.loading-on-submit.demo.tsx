"use client";

import { useState } from "react";
import { Input } from "../input";
import { Label } from "../label";
import { Button } from ".";

const send = () => new Promise((resolve) => setTimeout(resolve, 1500));

export function ButtonLoadingOnSubmitDemo() {
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  return (
    <form
      className="mx-auto flex w-full max-w-sm flex-col gap-3"
      onSubmit={async (event) => {
        event.preventDefault();
        const email = String(new FormData(event.currentTarget).get("email"));
        setSending(true);
        await send();
        setSending(false);
        setSentTo(email);
      }}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="button-loading-email">Invite a teammate</Label>
        <Input
          id="button-loading-email"
          name="email"
          type="email"
          required
          placeholder="name@acme.example"
        />
      </div>
      {/* While loading, the button keeps its width and ignores a second click. */}
      <Button type="submit" loading={sending} className="self-start">
        {sending ? "Sending" : "Send invite"}
      </Button>
      <p role="status" className="text-muted-foreground text-sm">
        {sentTo ? `Invite sent to ${sentTo}` : null}
      </p>
    </form>
  );
}
