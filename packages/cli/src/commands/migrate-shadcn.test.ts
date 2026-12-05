import { readFile } from "node:fs/promises";
import path from "node:path";
import { fixtureDirectory } from "@internal/testing/fixtures";
import { integrity, readTsconfigPaths } from "@kolamui/registry";
import { kolamJson, type RegistryItem } from "@kolamui/schema";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Context } from "../context";
import { shadcnMap } from "../migrate/shadcn/map";
import { buildPlan, readComponentsJson } from "../migrate/shadcn/plan";
import { createOutput } from "../output";

const prompts = vi.hoisted(() => ({ answers: [] as string[], asked: [] as unknown[] }));
vi.mock("@clack/prompts", () => ({
  isCancel: () => false,
  select: vi.fn(async (question: unknown) => {
    prompts.asked.push(question);
    return prompts.answers.shift();
  }),
}));
const mergeView = vi.hoisted(() => ({ shown: [] as unknown[] }));
vi.mock("../merge-view/run", () => ({
  runMergeView: vi.fn(async (plans: unknown[]) => {
    mergeView.shown.push(...plans);
    return "quit";
  }),
}));
const drawerSource = "export function Drawer() {\n  return null;\n}\n";
vi.mock("@kolamui/registry", async (original) => ({
  ...(await original<typeof import("@kolamui/registry")>()),
  fetchItem: vi.fn(
    async (): Promise<RegistryItem> => ({
      name: "drawer",
      kind: "component",
      version: "1.4.0",
      title: "Drawer",
      status: "stable",
      files: [
        {
          path: "drawer.tsx",
          target: "ui",
          content: drawerSource,
          sha256: integrity(drawerSource),
        },
      ],
    }),
  ),
}));

const { choose } = await import("./migrate-shadcn");
const root = fixtureDirectory("shadcn-next-app");

async function setup(options: { yes?: boolean } = {}) {
  const lines: string[] = [];
  const ctx: Context = {
    cwd: root,
    options: { yes: options.yes },
    out: createOutput({ json: false, stdout: { write: (t: string) => lines.push(t) }, env: {} }),
    env: {},
    interactive: true,
    version: "0.0.0",
  };
  const componentsJson = await readComponentsJson(root);
  if (!componentsJson) throw new Error("no components.json");
  const plan = await buildPlan({
    root,
    componentsJson,
    paths: await readTsconfigPaths(root),
    css: {
      path: "app/globals.css",
      text: await readFile(path.join(root, "app/globals.css"), "utf8"),
    },
    map: shadcnMap,
  });
  const config = kolamJson.parse({ tailwind: { css: "app/globals.css" }, primitives: "radix" });
  return { ctx, plan, config, lines };
}

beforeEach(() => {
  prompts.answers = [];
  prompts.asked = [];
  mergeView.shown = [];
});

describe("US-CLI-37", () => {
  it("asks Replace, Keep or Review for each matched component, defaulting by its state", async () => {
    const { ctx, plan, config } = await setup();
    prompts.answers = ["replace", "keep", "replace", "keep", "replace", "keep", "replace"];
    const picks = await choose(ctx, {}, plan, config);
    const asked = prompts.asked as {
      message: string;
      initialValue: string;
      options: { label: string }[];
    }[];
    expect(asked).toHaveLength(7);
    expect(asked[0]?.options.map((o) => o.label)).toEqual([
      "Replace with Kolam (backup kept)",
      "Keep mine (unmanaged)",
      "Review diff",
    ]);
    expect(asked.map((q) => [q.message.split(" ")[0], q.initialValue])).toEqual([
      ["button.tsx", "replace"],
      ["card.tsx", "keep"],
      ["dialog.tsx", "replace"],
      ["input.tsx", "keep"],
      ["label.tsx", "replace"],
      ["sheet.tsx", "review"],
      ["sonner.tsx", "replace"],
    ]);
    expect([...picks.values()]).toEqual([
      "replace",
      "keep",
      "replace",
      "keep",
      "replace",
      "keep",
      "replace",
    ]);
  });

  it("Review diff shows the file next to the Kolam item in the merge view, then asks Replace or Keep", async () => {
    const { ctx, plan, config } = await setup();
    prompts.answers = [
      "replace",
      "replace",
      "replace",
      "replace",
      "replace",
      "review",
      "replace",
      "replace",
    ];
    const picks = await choose(ctx, {}, plan, config);
    const sheet = plan.matched.find((r) => r.name === "sheet");
    expect(sheet && picks.get(sheet)).toBe("replace");
    expect(mergeView.shown).toHaveLength(1);
    const shown = mergeView.shown[0] as {
      path: string;
      theirs: Buffer;
      yours: Buffer;
      hunks: unknown[];
    };
    expect(shown.path).toBe("components/ui/sheet.tsx");
    expect(shown.theirs.toString()).toBe(drawerSource);
    expect(shown.yours.toString()).toContain("function SheetContent(");
    expect(shown.hunks.length).toBeGreaterThan(0);
    const followUp = prompts.asked[6] as { options: { label: string }[] };
    expect(followUp.options.map((o) => o.label)).toEqual([
      "Replace with Kolam (backup kept)",
      "Keep mine (unmanaged)",
    ]);
  });

  it("--no-tui shows the diff as plain lines instead", async () => {
    const { ctx, plan, config, lines } = await setup();
    prompts.answers = ["keep", "keep", "keep", "keep", "keep", "review", "keep", "keep"];
    await choose(ctx, { tui: false }, plan, config);
    expect(mergeView.shown).toHaveLength(0);
    const text = lines.join("");
    expect(text).toContain(
      "components/ui/sheet.tsx (yours) → components/ui/drawer.tsx (Kolam 1.4.0)",
    );
    expect(text).toContain("+ export function Drawer() {");
  });

  it("--yes takes the defaults without asking", async () => {
    const { ctx, plan, config } = await setup({ yes: true });
    const picks = await choose(ctx, {}, plan, config);
    expect(prompts.asked).toHaveLength(0);
    expect(Object.fromEntries([...picks].map(([row, action]) => [row.name, action]))).toEqual({
      button: "replace",
      card: "keep",
      dialog: "replace",
      input: "keep",
      label: "replace",
      sheet: "keep",
      sonner: "replace",
    });
  });
});
