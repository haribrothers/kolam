"use client";

import { useId } from "react";
import { Avatar } from "../../ui/src/avatar";
import { Badge } from "../../ui/src/badge";
import { Button } from "../../ui/src/button";
import { Card, CardAction, CardContent, CardFooter, CardHeader } from "../../ui/src/card";
import { Input } from "../../ui/src/input";
import { Switch } from "../../ui/src/switch";

/**
 * One block of markup for comparing themes: a profile card with an avatar, a badge, a labelled
 * input, a switch and two buttons. It uses semantic tokens only, so a theme changes how it looks
 * and never its markup or layout.
 */
export function ThemeDemo() {
  const inputId = useId();
  return (
    <Card data-testid="theme-demo">
      <CardHeader>
        <div className="flex items-center gap-3">
          <Avatar name="Vikram Rao" size="lg" />
          <div className="flex min-w-0 flex-col">
            <span className="font-semibold text-base text-foreground leading-snug">Vikram Rao</span>
            <span className="truncate text-muted-foreground text-sm">vikram@acme.example</span>
          </div>
        </div>
        <CardAction>
          <Badge variant="accent">Owner</Badge>
        </CardAction>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={inputId} className="font-medium text-foreground text-sm">
            Display name
          </label>
          <Input id={inputId} defaultValue="Vikram Rao" />
        </div>
        <Switch label="Email me updates" defaultChecked />
      </CardContent>
      <CardFooter className="justify-end">
        <Button variant="outline">Cancel</Button>
        <Button>Save</Button>
      </CardFooter>
    </Card>
  );
}
