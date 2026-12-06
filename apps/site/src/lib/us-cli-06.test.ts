import { describe, expect, it } from "vitest";
import type { InitOutputs } from "./init-output";
import { filesFromLines, initRun } from "./init-run";

const lines = [
  "kolam 1.2.0",
  "✔ Next.js 16 (App Router) · React 19 · TypeScript",
  "✔ Tailwind CSS 4.3 in app/globals.css",
  "",
  "  kolam.json       Project settings          New",
  "  app/globals.css  Theme tokens, +942 lines  Edited",
  "  .mcp.json        Kolam MCP server          New",
  "",
  "Done. Add your first component: npx kolamui add button",
];

const outputs = {
  command: "npx kolamui@latest init --yes",
  frameworks: {
    next: {
      framework: "next",
      detected: true,
      lines,
      config: {
        tailwind: { css: "app/globals.css" },
        aliases: { ui: "@/components/ui", lib: "@/lib" },
      },
    },
  },
} as unknown as InitOutputs;

describe("US-CLI-06", () => {
  it("reads the file table init prints: path, what it is and New, Edited or Kept", () => {
    expect(filesFromLines(lines)).toEqual([
      { path: "kolam.json", label: "Project settings", status: "New" },
      { path: "app/globals.css", label: "Theme tokens, +942 lines", status: "Edited" },
      { path: ".mcp.json", label: "Kolam MCP server", status: "New" },
    ]);
    expect(filesFromLines(["Done.", "✔ Next.js 16"])).toEqual([]);
  });

  it("splits a recorded run into the version, the checks and what follows the questions", () => {
    const run = initRun(outputs);
    expect(run.versionLine).toBe("kolam 1.2.0");
    expect(run.framework).toBe("Next.js 16");
    expect(run.checks).toEqual(lines.slice(1, 3));
    expect(run.after[0]).toContain("kolam.json");
    expect(run.after.at(-1)).toBe("Done. Add your first component: npx kolamui add button");
    expect(JSON.parse(run.kolamJson).tailwind.css).toBe("app/globals.css");
  });
});
