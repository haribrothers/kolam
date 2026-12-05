"use client";

import type { ReactNode } from "react";
import { Breadcrumb } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

/** Every state on the Breadcrumb sheet: the default path and a collapsed one. */
export function BreadcrumbStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-4">
      <Panel label="default">
        <Breadcrumb
          items={[
            { label: "Home", href: "#home" },
            { label: "Docs", href: "#docs" },
            { label: "Button" },
          ]}
        />
      </Panel>
      <Panel label="collapsed">
        <Breadcrumb
          aria-label="Breadcrumb, collapsed"
          maxItems={3}
          items={[
            { label: "Home", href: "#home" },
            { label: "Docs", href: "#docs" },
            { label: "Components", href: "#components" },
            { label: "Forms", href: "#forms" },
            { label: "Field" },
          ]}
        />
      </Panel>
    </div>
  );
}
