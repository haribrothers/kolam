"use client";

import { Button } from "../../../src/button";
import { useAddress } from "./blog-app";
import { SideColumn } from "./side-column";
import { SiteFrame } from "./site-frame";

/** The blog's page for a post that isn't there. */
export function MissingPost() {
  const address = useAddress();
  return (
    <SiteFrame currentPath="">
      <div className="grid gap-x-14 gap-y-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,18.75rem)]">
        <div className="min-w-0 pt-2">
          <h1 className="h1 text-balance">That post isn’t here</h1>
          <p className="lead mt-3 text-muted-foreground">
            It may have a new address, or the link has a typo.
          </p>
          <Button className="mt-6" render={<a href={address("/")} />}>
            See all writing
          </Button>
        </div>
        <SideColumn />
      </div>
    </SiteFrame>
  );
}
