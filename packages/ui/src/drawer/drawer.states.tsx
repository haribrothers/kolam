"use client";

import { type ReactNode, useState } from "react";
import { Drawer, DrawerBody, DrawerContent, DrawerHeader, DrawerTitle } from ".";
import { FilterList, SortOptions } from "./drawer.demo";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex justify-center">{children}</div>
    </section>
  );
}

/** A phone-sized frame; the open drawer renders inside it. */
function Phone({ children }: { children: (container: HTMLElement) => ReactNode }) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <div
      ref={setContainer}
      className="relative h-96 w-60 overflow-hidden rounded-3xl border-[length:var(--drawer-frame-border-width,4px)] border-foreground bg-background"
    >
      {container ? children(container) : null}
    </div>
  );
}

/** Every state on the Drawer sheet: open at half height, and dragged up to full. */
export function DrawerStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-4">
      <Panel label="half open">
        <Phone>
          {(container) => (
            <Drawer open snapPoints={[0.5, 1]} container={container}>
              <DrawerContent>
                <DrawerHeader>
                  <DrawerTitle>Sort by</DrawerTitle>
                </DrawerHeader>
                <DrawerBody>
                  <SortOptions value="Newest" onChange={() => {}} />
                </DrawerBody>
              </DrawerContent>
            </Drawer>
          )}
        </Phone>
      </Panel>
      <Panel label="full">
        <Phone>
          {(container) => (
            <Drawer open snapPoints={[1]} container={container}>
              <DrawerContent>
                <DrawerHeader>
                  <DrawerTitle>Filters</DrawerTitle>
                </DrawerHeader>
                <DrawerBody>
                  <FilterList />
                </DrawerBody>
              </DrawerContent>
            </Drawer>
          )}
        </Phone>
      </Panel>
    </div>
  );
}
