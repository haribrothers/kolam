"use client";

import { Button } from "../../../src/button";
import { EmptyState } from "../../../src/empty-state";
import { Icon } from "../../../src/icon";
import { AppShell } from "./app-shell";
import { useApp } from "./dashboard-app";

/** The app's page for an address with nothing behind it. */
export function MissingPage() {
  const { address } = useApp();
  return (
    <AppShell currentPath="">
      <div className="flex min-h-[70svh] items-center justify-center p-4 sm:p-6">
        <EmptyState
          headingLevel={1}
          icon={<Icon name="search" />}
          title="We can’t find that page"
          description="It may have moved, or its address has a typo."
          action={<Button render={<a href={address("/")} />}>Go to the overview</Button>}
        />
      </div>
    </AppShell>
  );
}
