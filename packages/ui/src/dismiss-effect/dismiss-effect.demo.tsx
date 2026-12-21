"use client";

import { useState } from "react";
import { Button } from "../button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "../card";
import { DismissEffect } from ".";

const notices = [
  { id: "plan", title: "Your trial ends in 3 days", body: "Pick a plan to keep your themes." },
  { id: "tip", title: "Tip: press K for search", body: "Find any page from anywhere." },
];

/** Two notices; each Dismiss shreds its card away and the list closes up. */
export function DismissEffectDemo() {
  const [shown, setShown] = useState(notices);
  return (
    <div className="flex w-80 flex-col gap-3" data-testid="dismiss-list">
      {shown.map((notice) => (
        <DismissEffect
          key={notice.id}
          onDismissed={() => setShown((list) => list.filter((item) => item.id !== notice.id))}
        >
          <Card>
            <CardHeader>
              <CardTitle>{notice.title}</CardTitle>
              <CardDescription>{notice.body}</CardDescription>
            </CardHeader>
            <CardFooter>
              <Button variant="outline" size="sm" data-dismiss="">
                Dismiss
              </Button>
            </CardFooter>
          </Card>
        </DismissEffect>
      ))}
      {shown.length === 0 ? (
        <Button variant="ghost" onClick={() => setShown(notices)}>
          Show the notices again
        </Button>
      ) : null}
    </div>
  );
}
