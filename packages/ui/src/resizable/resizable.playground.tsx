"use client";

import { Resizable, ResizableHandle, ResizablePanel, type ResizableProps } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = { direction: "horizontal" };

/** One Resizable with two panels, with exactly the props the docs preview sets. */
export function ResizablePlayground(props: Partial<ResizableProps>) {
  return (
    <div className="h-56 w-[600px] max-w-full overflow-hidden rounded-card border border-border bg-surface">
      <Resizable direction="horizontal" {...props}>
        <ResizablePanel defaultSize={40} minSize={20}>
          <div className="flex h-full items-center justify-center p-3 text-sm">Sidebar</div>
        </ResizablePanel>
        <ResizableHandle aria-label="Resize panels" />
        <ResizablePanel minSize={30}>
          <div className="flex h-full items-center justify-center p-3 text-sm">Content</div>
        </ResizablePanel>
      </Resizable>
    </div>
  );
}
