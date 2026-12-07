"use client";

import { useState } from "react";
import { PlusIcon } from "../../demo/icons";
import { Badge } from "../badge";
import { Button } from "../button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from ".";

const apps = [
  { name: "Calendar", detail: "Adds due dates to your calendar." },
  { name: "Chat", detail: "Posts updates to a channel." },
  { name: "Storage", detail: "Attaches files from your drive." },
];

export function CardListWithActionsDemo() {
  const [connected, setConnected] = useState(["Calendar"]);
  const toggle = (name: string) =>
    setConnected((current) =>
      current.includes(name) ? current.filter((app) => app !== name) : [...current, name],
    );
  return (
    <Card className="mx-auto w-full max-w-md">
      <CardHeader>
        <CardTitle>Connected apps</CardTitle>
        <CardDescription>{`${connected.length} of ${apps.length} connected`}</CardDescription>
        {/* The header's action sits at the top corner, beside the title and description. */}
        <CardAction>
          <Button size="sm" variant="outline" startIcon={<PlusIcon />}>
            Browse apps
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="gap-0">
        <ul className="flex flex-col">
          {apps.map((app) => {
            const on = connected.includes(app.name);
            return (
              <li
                key={app.name}
                className="flex flex-wrap items-center justify-between gap-3 border-border border-t py-3 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-medium">
                    {app.name}
                    {on ? (
                      <Badge variant="success" size="sm">
                        Connected
                      </Badge>
                    ) : null}
                  </p>
                  <p className="text-muted-foreground text-xs">{app.detail}</p>
                </div>
                <Button
                  size="sm"
                  variant={on ? "ghost" : "secondary"}
                  aria-label={`${on ? "Disconnect" : "Connect"} ${app.name}`}
                  onClick={() => toggle(app.name)}
                >
                  {on ? "Disconnect" : "Connect"}
                </Button>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
