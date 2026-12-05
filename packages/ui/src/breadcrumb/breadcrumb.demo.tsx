"use client";

import { Breadcrumb } from ".";

export function BreadcrumbDemo() {
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb
        items={[
          { label: "Home", href: "#home" },
          { label: "Docs", href: "#docs" },
          { label: "Button" },
        ]}
      />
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
    </div>
  );
}
