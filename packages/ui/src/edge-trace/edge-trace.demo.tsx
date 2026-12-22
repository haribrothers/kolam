import { Badge } from "../badge";
import { Button } from "../button";
import { CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "../card";
import { EdgeTrace } from ".";

export function EdgeTraceDemo() {
  return (
    <EdgeTrace padding="lg" className="w-80 max-w-full">
      <CardHeader>
        <CardTitle>Studio</CardTitle>
        <CardAction>
          <Badge variant="accent">Most chosen</Badge>
        </CardAction>
        <CardDescription>For shops with more than one counter.</CardDescription>
      </CardHeader>
      <p className="m-0 font-semibold text-3xl text-foreground tracking-tight">
        ₹2,400 <span className="font-normal text-muted-foreground text-sm">a month</span>
      </p>
      <ul className="m-0 flex list-none flex-col gap-2 p-0 text-muted-foreground">
        <li>Five counters and one shared stock list</li>
        <li>Bills in Tamil, Hindi and English</li>
        <li>Dues reminders by message</li>
      </ul>
      <CardFooter>
        <Button className="w-full">Start 30 days free</Button>
      </CardFooter>
    </EdgeTrace>
  );
}
