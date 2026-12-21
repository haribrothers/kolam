"use client";

import { useState } from "react";
import { Switch } from "../switch";
import { SendFlight } from ".";

/** A reply box: Send folds into a plane that flies off, or drops when the network is off. */
export function SendFlightDemo() {
  const [online, setOnline] = useState(true);
  return (
    <div className="flex w-80 flex-col gap-3 rounded-card border border-border bg-surface p-4">
      <p className="m-0 rounded-control bg-background-sunken p-3 text-foreground text-sm">
        Thanks, the new theme looks great on the phone too.
      </p>
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-muted-foreground text-sm">
          <Switch id="send-flight-online" checked={online} onCheckedChange={setOnline} />
          <label htmlFor="send-flight-online">Online</label>
        </span>
        <SendFlight
          data-testid="send-flight"
          onSend={() =>
            new Promise((resolve, reject) => setTimeout(online ? resolve : reject, 900))
          }
        />
      </div>
    </div>
  );
}
