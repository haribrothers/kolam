"use client";

import { MittiCartProvider } from "../../../lib/mitti-store/cart";
import { MittiHeader, mittiLinks } from "../../../lib/mitti-store/mitti-header";
import { Button } from "../../../src/button";
import { EmptyState } from "../../../src/empty-state";
import { Icon } from "../../../src/icon";
import { useStore } from "./store-app";

/** The shop's page for an address with nothing behind it. */
export function MissingPage({ title, description }: { title: string; description: string }) {
  const { shopHref, journalHref, accountHref, checkoutHref } = useStore().hrefs;
  return (
    <MittiCartProvider>
      <main className="flex min-h-svh flex-col bg-background text-foreground">
        <MittiHeader
          homeHref={shopHref}
          links={mittiLinks(shopHref, journalHref)}
          searchHref={shopHref}
          accountHref={accountHref}
          cartHref={checkoutHref}
        />
        <div className="flex flex-1 items-center justify-center px-4 py-16">
          <EmptyState
            headingLevel={1}
            icon={<Icon name="search" />}
            title={title}
            description={description}
            action={<Button render={<a href={shopHref} />}>Browse the shop</Button>}
          />
        </div>
      </main>
    </MittiCartProvider>
  );
}
