import type { ReactNode } from "react";
import { CodeBlock } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

const save = `import { Button } from "@/components/ui/button";

export function Save() {
  return <Button variant="outline">Save changes</Button>;
}`;

const kolamJson = `{
  "$schema": "https://kolamui.com/schema.json",
  "primitives": "base-ui",
  "theme": "kolam",
  "tailwind": { "css": "app/globals.css", "prefix": "" },
  "aliases": {
    "components": "@/components",
    "ui": "@/components/ui",
    "hooks": "@/hooks",
    "lib": "@/lib"
  },
  "ai": { "tools": ["agents-md"] },
  "registries": {},
  "iconLibrary": "kolam",
  "rsc": true,
  "telemetry": false,
  "mcp": { "allowRemoteSources": false },
  "fonts": { "sans": "geist", "mono": "geist-mono" },
  "density": "default",
  "radius": "md",
  "layoutStyle": "flat",
  "version": 1
}`;

/** Every state on the Chat & code sheet: code, terminal, tabs, diff, collapsed and copied. */
export function CodeBlockStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-4">
      <Panel label="code · line numbers and highlight">
        <CodeBlock title="save.tsx" language="tsx" code={save} lineNumbers highlight={[4]} />
      </Panel>
      <Panel label="terminal">
        <CodeBlock
          variant="terminal"
          code={`$ npx kolamui add dialog\n✔ Added dialog, drawer and button\n! button.tsx has local changes. Merged them.\n✖ Couldn't reach the registry. Try again.`}
        />
      </Panel>
      <Panel label="install · tabs">
        <CodeBlock
          variant="terminal"
          tabs={[
            { label: "pnpm", code: "$ pnpm dlx kolamui add code-block" },
            { label: "npm", code: "$ npx kolamui add code-block" },
            { label: "yarn", code: "$ yarn dlx kolamui add code-block" },
            { label: "bun", code: "$ bunx kolamui add code-block" },
          ]}
        />
      </Panel>
      <Panel label="diff">
        <CodeBlock
          variant="diff"
          title="kolam.json"
          code={`@@ -4,3 +4,3 @@\n-  theme: "kolam",\n+  theme: "turmeric",\n   radius: "md",`}
        />
      </Panel>
      <Panel label="long · collapsed">
        <CodeBlock
          title="kolam.json"
          language="json"
          code={kolamJson}
          lineNumbers
          collapseAfter={4}
        />
      </Panel>
      <Panel label="wrap">
        <CodeBlock
          language="bash"
          wrap
          code="npx kolamui add button card dialog drawer dropdown-menu input select tabs toast tooltip"
        />
      </Panel>
    </div>
  );
}
