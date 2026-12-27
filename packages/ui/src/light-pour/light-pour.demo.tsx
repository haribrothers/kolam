import { useRef } from "react";
import { Badge } from "../badge";
import { Button } from "../button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "../card";
import { LightPour } from ".";

export function LightPourDemo() {
  const card = useRef<HTMLDivElement>(null);
  return (
    <LightPour
      target={card}
      className="flex h-[26rem] max-w-3xl items-end justify-center rounded-card border border-border bg-background px-8 pb-12"
    >
      <Card ref={card} className="w-full max-w-sm">
        <CardHeader>
          <Badge variant="accent" className="w-fit">
            New
          </Badge>
          <CardTitle>Studio for teams</CardTitle>
          <CardDescription>Themes, Figma sync and the builder, shared by everyone.</CardDescription>
        </CardHeader>
        <CardFooter className="justify-between">
          <span className="font-semibold text-foreground text-lg">₹1,499 a month</span>
          <Button size="sm">Start a trial</Button>
        </CardFooter>
      </Card>
    </LightPour>
  );
}
