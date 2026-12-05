"use client";

import { Resizable, ResizableHandle, ResizablePanel } from ".";

export function ResizableDemo() {
  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <div
        data-testid="docs-split"
        className="h-56 w-[600px] max-w-full overflow-hidden rounded-card border border-border bg-surface"
      >
        <Resizable direction="horizontal" autoSaveId="docs-split">
          <ResizablePanel defaultSize={30} minSize={20} maxSize={50} collapsible>
            <nav aria-label="Docs" className="flex h-full flex-col gap-1 p-3 text-sm">
              <span className="font-medium">Sidebar</span>
              <span className="text-muted-foreground">Getting started</span>
              <span className="text-muted-foreground">Components</span>
            </nav>
          </ResizablePanel>
          <ResizableHandle aria-label="Resize sidebar" />
          <ResizablePanel minSize={30}>
            <div className="flex h-full items-center justify-center p-3 text-sm">Content</div>
          </ResizablePanel>
        </Resizable>
      </div>
      <div className="h-72 w-[600px] max-w-full overflow-hidden rounded-card border border-border bg-surface">
        <Resizable direction="vertical">
          <ResizablePanel defaultSize={60} minSize={25}>
            <div className="flex h-full items-center justify-center p-3 text-sm">Editor</div>
          </ResizablePanel>
          <ResizableHandle aria-label="Resize terminal" />
          <ResizablePanel minSize={20}>
            <div className="flex h-full items-center justify-center p-3 text-sm">Terminal</div>
          </ResizablePanel>
        </Resizable>
      </div>
    </div>
  );
}
