import { checkRegistry, type SourceFiles, themeTokenCount } from "@kolamui/registry";

// The "Publish a registry" page's example: a small registry built with the same checks and output
// as `kolam build`, at site build time, so the built JSON (versions, statuses, sha256 hashes) on the
// page is what the CLI writes.

export const sampleManifest = {
  name: "acme",
  homepage: "https://design.acme.example",
  items: [
    {
      name: "data-card",
      kind: "component",
      version: "1.2.0",
      status: "stable",
      title: "Data card",
      summary: "A card with a number and a trend.",
      primitives: ["base-ui", "radix"],
      packages: ["@kolamui/motion"],
      uses: ["card", "badge"],
      files: ["registry/ui/data-card.tsx", "registry/hooks/use-count-up.ts"],
    },
    {
      name: "acme-theme",
      kind: "theme",
      version: "1.0.0",
      status: "stable",
      title: "Acme theme",
      summary: "Acme's colours on top of Kolam's tokens.",
      tokens: {
        light: {
          accent: "#0F766E",
          "accent-hover": "#115E59",
          "accent-foreground": "#FFFFFF",
          "accent-text": "#0F766E",
          "accent-subtle": "#F0FDFA",
          ring: "#0F766E",
        },
      },
    },
    {
      name: "invoice-01",
      kind: "block",
      version: "0.3.0",
      status: "preview",
      title: "Invoice 01",
      summary: "An invoice with line items and totals.",
      uses: ["data-card"],
      files: ["registry/blocks/invoice-01/*"],
    },
  ],
};

const sources: Record<string, string> = {
  "registry/ui/data-card.tsx": `import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useCountUp } from "@/hooks/use-count-up";

export function DataCard({ label, value, change }: DataCardProps) {
  const shown = useCountUp(value);
  return (
    <Card>
      <CardContent>
        <p className="text-muted-foreground">{label}</p>
        <p className="font-semibold text-2xl">{shown}</p>
        <Badge variant="success">{change}</Badge>
      </CardContent>
    </Card>
  );
}

export interface DataCardProps {
  label: string;
  value: number;
  change: string;
}
`,
  "registry/hooks/use-count-up.ts": `import { useEffect, useState } from "react";

export function useCountUp(value: number) {
  const [shown, setShown] = useState(value);
  useEffect(() => setShown(value), [value]);
  return shown;
}
`,
  "registry/blocks/invoice-01/invoice-01.tsx": `import { DataCard } from "@/components/ui/data-card";

export function Invoice01() {
  return <DataCard label="Total due" value={1284} change="+12%" />;
}
`,
  "registry/blocks/invoice-01/line-items.tsx": `export function LineItems() {
  return <table />;
}
`,
};

/** The sample sources as the build reads them from a folder. */
const memoryFiles: SourceFiles = {
  async expand(pattern) {
    if (!pattern.includes("*")) return [pattern];
    const prefix = pattern.slice(0, pattern.indexOf("*"));
    return Object.keys(sources)
      .filter((file) => file.startsWith(prefix))
      .sort();
  },
  async problem(file) {
    return file in sources ? undefined : `${file} doesn't exist.`;
  },
  async read(file) {
    return new TextEncoder().encode(sources[file] ?? "");
  },
};

export interface BuiltSample {
  name: string;
  /** The build line, as `kolam build` prints it. */
  line: string;
  /** The item's built JSON, `public/r/<name>.json`. */
  json: string;
}

const kilobytes = (bytes: number) => `${(bytes / 1000).toFixed(1)} kB`;
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** Builds the sample registry. Throws when the build reports a problem. */
export async function buildSample(): Promise<{ items: BuiltSample[]; indexLine: string }> {
  const result = await checkRegistry(sampleManifest, memoryFiles, { externalUses: true });
  if (result.problems.length > 0) {
    throw new Error(
      `The publish sample doesn't build: ${result.problems.map((p) => p.message).join("; ")}`,
    );
  }
  const items = result.items.map((item) => {
    const json = `${JSON.stringify(item, null, 2)}\n`;
    const tokens = item.kind === "theme" ? themeTokenCount(item) : undefined;
    const size = tokens !== undefined ? plural(tokens, "token") : plural(item.files.length, "file");
    return {
      name: item.name,
      line: `✔ ${item.name} → public/r/${item.name}.json · ${size} · ${kilobytes(new TextEncoder().encode(json).length)}`,
      json,
    };
  });
  return { items, indexLine: `✔ public/r/index.json index of ${plural(items.length, "item")}` };
}
