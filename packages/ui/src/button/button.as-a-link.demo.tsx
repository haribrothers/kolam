"use client";

import { ArrowRightIcon } from "../../demo/icons";
import { Button } from ".";

export function ButtonAsALinkDemo() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-start gap-4">
      <div>
        <h2 className="font-medium">Your workspace is ready</h2>
        <p className="text-muted-foreground text-sm">
          Add your first page, or read how pages and themes fit together.
        </p>
      </div>
      {/* Navigation is a link that looks like a button, so it can open in a new tab. */}
      <div className="flex flex-wrap items-center gap-3">
        <Button render={<a href="#new-page" />} endIcon={<ArrowRightIcon />}>
          Add a page
        </Button>
        <Button variant="outline" render={<a href="#guide" />}>
          Read the guide
        </Button>
        <Button variant="link" render={<a href="#skip" />}>
          Skip for now
        </Button>
      </div>
    </div>
  );
}
