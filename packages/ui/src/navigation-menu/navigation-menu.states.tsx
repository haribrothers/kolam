"use client";

import { type ReactNode, useState } from "react";
import { NavigationMenu } from ".";
import { siteItems } from "./navigation-menu.demo";

function Panel({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <section
      className={
        wide
          ? "col-span-2 flex flex-col gap-3 rounded-card border border-border p-4"
          : "flex flex-col gap-3 rounded-card border border-border p-4"
      }
    >
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

/** Renders the open panel inside the panel, so it takes the panel's look and shows in captures. */
function Inline({ children }: { children: (container: HTMLElement) => ReactNode }) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <div className="relative min-h-40">
      {container ? children(container) : null}
      <div ref={setContainer} />
    </div>
  );
}

/** Every state on the Navigation menu sheet: simple links, and a panel open under "Products". */
export function NavigationMenuStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-4">
      <Panel label="panel open" wide>
        <Inline>
          {(container) => (
            <NavigationMenu items={siteItems} defaultValue="Products" container={container} />
          )}
        </Inline>
      </Panel>
      <Panel label="simple links">
        <NavigationMenu
          aria-label="Simple"
          items={[
            { label: "Docs", href: "#docs" },
            { label: "Blog", href: "#blog" },
            { label: "Pricing", href: "#pricing" },
          ]}
        />
      </Panel>
    </div>
  );
}
