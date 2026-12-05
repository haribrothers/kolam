"use client";

import { type ReactNode, useEffect, useState } from "react";
import { Toast, Toaster, toast } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex min-h-24 items-center justify-center">{children}</div>
    </section>
  );
}

/** A real region drawn inside the panel, holding three toasts that stay. */
function Stacked() {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  useEffect(() => {
    for (const title of ["Theme published", "Changes saved", "3 members invited"]) {
      toast({ title, duration: Number.POSITIVE_INFINITY });
    }
  }, []);
  return (
    <div className="relative h-28 w-full">
      <Toaster container={container} className="right-auto bottom-4 left-1/2 -translate-x-1/2" />
      <div ref={setContainer} />
    </div>
  );
}

/** Every state on the Toast sheet: success, error with an action, loading and stacked. */
export function ToastStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="success">
        <Toast variant="success" title="Changes saved" description="Your theme is live." />
      </Panel>
      <Panel label="error with action">
        <Toast
          variant="error"
          title="Couldn't upload logo.png"
          description="The file is over 10 MB."
          action={{ label: "Retry", onClick: () => {} }}
        />
      </Panel>
      <Panel label="loading">
        <Toast variant="loading" title="Publishing theme…" />
      </Panel>
      <Panel label="stacked">
        <Stacked />
      </Panel>
      <Panel label="warning">
        <Toast
          variant="warning"
          title="2 seats left"
          description="Add seats before inviting more."
        />
      </Panel>
      <Panel label="info">
        <Toast variant="info" title="New version available" description="Reload to update." />
      </Panel>
    </div>
  );
}
