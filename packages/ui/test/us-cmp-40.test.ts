// @vitest-environment node
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";

interface CoverageEntry {
  shadcn: string;
  kolam: string;
  planned?: boolean;
  phase?: number;
}

interface ItemJson {
  name: string;
  title: string;
  meta?: { category?: string; keywords?: string[] };
}

const root = fileURLToPath(new URL("../", import.meta.url));
const repo = path.resolve(root, "../..");
const kebab = (name: string) => name.toLowerCase().replace(/\s+/g, "-");

/**
 * The index entries planned for the full release that have no component folder yet, with the
 * phase that builds each one. Together with the folders that have an index category they make the
 * full-release index.
 */
const plannedEntries = [
  { name: "attachment", title: "Attachment", category: "ai-chat", phase: 3 },
  { name: "marker", title: "Marker", category: "ai-chat", phase: 3 },
  { name: "message", title: "Message", category: "ai-chat", phase: 3 },
  { name: "message-scroller", title: "Message scroller", category: "ai-chat", phase: 3 },
  { name: "prompt-input", title: "Prompt input", category: "ai-chat", phase: 3 },
  { name: "trace", title: "Trace", category: "ai-chat", phase: 3 },
  { name: "chart", title: "Chart", category: "advanced", phase: 3 },
  { name: "data-table", title: "Data table", category: "advanced", phase: 3 },
  { name: "file-manager", title: "File manager", category: "advanced", phase: 8 },
  { name: "flow-canvas", title: "Flow canvas", category: "advanced", phase: 8 },
  { name: "image-cropper", title: "Image cropper", category: "advanced", phase: 8 },
  { name: "log-viewer", title: "Log viewer", category: "advanced", phase: 8 },
  { name: "media-player", title: "Media player", category: "advanced", phase: 8 },
  { name: "rich-text-editor", title: "Rich text editor", category: "advanced", phase: 8 },
  { name: "whiteboard", title: "Whiteboard", category: "advanced", phase: 8 },
  { name: "meeting-calendar", title: "Event calendar", category: "advanced", phase: 9 },
  { name: "gantt-chart", title: "Gantt chart", category: "advanced", phase: 9 },
  { name: "kanban-board", title: "Kanban board", category: "advanced", phase: 9 },
  { name: "notification-center", title: "Notification center", category: "advanced", phase: 9 },
  { name: "map", title: "Map", category: "advanced", phase: 11 },
  { name: "spreadsheet", title: "Spreadsheet grid", category: "advanced", phase: 11 },
];

let coverage: CoverageEntry[];
const items = new Map<string, ItemJson>();
let migration: Record<string, { kolam: string | null }>;

beforeAll(async () => {
  coverage = JSON.parse(await readFile(path.join(root, "shadcn-coverage.json"), "utf8"));
  for (const name of await readdir(path.join(root, "src"))) {
    if (!(await stat(path.join(root, "src", name))).isDirectory()) continue;
    items.set(name, JSON.parse(await readFile(path.join(root, "src", name, "item.json"), "utf8")));
  }
  migration = JSON.parse(
    await readFile(path.join(repo, "packages/cli/migrate/shadcn-map.json"), "utf8"),
  ).components;
});

describe("US-CMP-40 Cover every shadcn/ui component and more", () => {
  it("maps each of the 66 shadcn/ui components to a Kolam item, or a planned one with its phase", () => {
    expect(coverage).toHaveLength(66);
    expect(new Set(coverage.map((entry) => entry.shadcn)).size).toBe(66);
    for (const entry of coverage) {
      expect(entry.kolam, entry.shadcn).toMatch(/^[a-z][a-z0-9-]*$/);
      if (items.has(entry.kolam)) {
        expect(entry.planned, `${entry.shadcn} → ${entry.kolam} is built`).toBeUndefined();
        continue;
      }
      expect(entry.planned, `${entry.shadcn} → ${entry.kolam} isn't built yet`).toBe(true);
      expect(entry.phase, `${entry.shadcn} names the phase that builds it`).toBeGreaterThan(2);
      expect(plannedEntries.find((planned) => planned.name === entry.kolam)?.phase).toBe(
        entry.phase,
      );
    }
  });

  it("covers every component the shadcn/ui migration knows, with the same Kolam item", () => {
    const covered = new Map(coverage.map((entry) => [kebab(entry.shadcn), entry.kolam]));
    for (const [name, mapping] of Object.entries(migration)) {
      expect(covered.has(name), `${name} is in the coverage file`).toBe(true);
      if (mapping.kolam) expect(covered.get(name), name).toBe(mapping.kolam);
    }
  });

  it("finds a renamed item by its shadcn/ui name, through its name or keywords", () => {
    const renamed = coverage.filter((entry) => entry.kolam !== kebab(entry.shadcn));
    expect(renamed.map((entry) => `${entry.shadcn} → ${entry.kolam}`)).toEqual(
      expect.arrayContaining([
        "Command → command-palette",
        "Sonner → toast",
        "Empty → empty-state",
        "Form → field",
      ]),
    );
    for (const entry of renamed) {
      const item = items.get(entry.kolam);
      if (!item) continue;
      const wanted = entry.shadcn.toLowerCase();
      const found =
        entry.kolam.includes(kebab(wanted)) ||
        (item.meta?.keywords ?? []).some((keyword) => keyword.toLowerCase() === wanted);
      expect(found, `"${entry.shadcn}" finds ${entry.kolam}`).toBe(true);
    }
  });

  it("plans 97 index entries for the full release: 82 core (7 in AI & chat) and 15 Advanced", () => {
    const built = [...items.values()]
      .filter((item) => item.meta?.category)
      .map((item) => ({ name: item.name, category: item.meta?.category }));
    expect(built).toHaveLength(76);
    const index = [...built, ...plannedEntries];
    expect(new Set(index.map((entry) => entry.name)).size).toBe(index.length);
    expect(index).toHaveLength(97);
    const advanced = index.filter((entry) => entry.category === "advanced");
    expect(advanced).toHaveLength(15);
    expect(index.length - advanced.length).toBe(82);
    expect(index.filter((entry) => entry.category === "ai-chat")).toHaveLength(7);
  });

  it("lists the AI & chat and Advanced entries the index shows once they ship", () => {
    // Built folders and planned entries together: an entry moves from one to the other when it ships.
    const titles = (category: string) =>
      [
        ...[...items.values()].map((item) => ({
          title: item.title,
          category: item.meta?.category,
        })),
        ...plannedEntries,
      ]
        .filter((entry) => entry.category === category)
        .map((entry) => entry.title)
        .sort();
    expect(titles("ai-chat")).toEqual([
      "Attachment",
      "Bubble",
      "Marker",
      "Message",
      "Message scroller",
      "Prompt input",
      "Trace",
    ]);
    expect(titles("advanced")).toEqual([
      "Chart",
      "Data table",
      "Event calendar",
      "File manager",
      "Flow canvas",
      "Gantt chart",
      "Image cropper",
      "Kanban board",
      "Log viewer",
      "Map",
      "Media player",
      "Notification center",
      "Rich text editor",
      "Spreadsheet grid",
      "Whiteboard",
    ]);
  });

  it("builds items in Kolam's registry format and never produces or reads shadcn registry JSON", async () => {
    const sources = [
      "packages/registry-build/src/cli.ts",
      "packages/registry-build/src/kolam-items.ts",
      "packages/registry-build/src/component-docs.ts",
      "packages/registry/src/build.ts",
      "packages/registry/src/write-registry.ts",
    ];
    for (const file of sources) {
      const text = await readFile(path.join(repo, file), "utf8");
      expect(text, file).not.toMatch(
        /ui\.shadcn\.com\/schema|registry-item\.json|"registry\.json"/,
      );
    }
  });
});
