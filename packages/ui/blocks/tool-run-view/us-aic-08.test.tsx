import { act, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { primitiveNames, renderWith } from "../../test/ai-blocks";
import { runSample } from "./sample-data";
import { jsonText, type Run, ToolRunView } from "./tool-run-view";

const panel = (name: string) => screen.getByRole("region", { name });
const row = (name: string) =>
  within(panel("Steps")).getByRole("button", { name: new RegExp(`^${name}`) });
const oneStep = (step: Partial<Run["steps"][number]>): Run => ({
  ...runSample,
  id: "run_one",
  steps: [
    {
      type: "tool-call",
      id: "one",
      tool: "shell",
      label: "Ran it",
      status: "succeeded",
      ...step,
    } as Run["steps"][number],
  ],
});

afterEach(() => vi.unstubAllGlobals());

describe.each(primitiveNames)(
  "US-AIC-08 Review a tool call's input, output and changes (%s)",
  (name) => {
    it("shows what the edit was given, and that its output waits for an OK", () => {
      renderWith(name, <ToolRunView />);
      expect(panel("Input").querySelector("pre")?.textContent?.trim()).toBe(
        '{ "files": ["app/customers/page.tsx", "…/columns.tsx", "lib/api.ts"] }',
      );
      expect(panel("Output").querySelector("pre")).toHaveTextContent(/^Waiting for your OK$/);
    });

    it("reads Tool: files.write and Took — while the step waits", () => {
      const { container } = renderWith(name, <ToolRunView />);
      const meta = container.querySelector("[data-slot=tool-run-view-meta]") as HTMLElement;
      expect([...meta.children].map((part) => part.textContent)).toEqual([
        "Tool: files.write",
        "Took —",
      ]);
    });

    it("previews each file's lines as a diff, removed in the danger colour and added in success", () => {
      renderWith(name, <ToolRunView />);
      const blocks = [
        ...screen.getByRole("alertdialog").querySelectorAll<HTMLElement>("[data-variant=diff]"),
      ];
      expect(
        blocks.map((block) => block.querySelector("[data-slot=code-block-header]")?.textContent),
      ).toEqual([
        expect.stringContaining("app/customers/page.tsx"),
        expect.stringContaining("app/customers/columns.tsx"),
        expect.stringContaining("lib/api.ts"),
      ]);
      const lines = [
        ...(blocks[2] as HTMLElement).querySelectorAll<HTMLElement>("[data-slot=code-block-text]"),
      ];
      const line = (text: string) => lines.find((entry) => entry.textContent === text);
      expect(line('-  return fetch("/api/customers")')).toHaveClass("text-code-danger");
      // biome-ignore lint/suspicious/noTemplateCurlyInString: the line is code
      expect(line("+  return fetch(`/api/customers?${params}`)")).toHaveClass("text-code-success");
    });

    it("counts in the file list exactly the lines the diffs hold", () => {
      const edit = runSample.steps.find((step) => step.type === "tool-call" && step.files);
      const files = edit?.type === "tool-call" ? (edit.files ?? []) : [];
      for (const file of files) {
        const signs = file.diff?.split("\n").map((line) => line[0]) ?? [];
        expect(signs.filter((sign) => sign === "+")).toHaveLength(file.additions);
        expect(signs.filter((sign) => sign === "-")).toHaveLength(file.deletions);
      }
    });

    it("shows JSON output as code and plain text as it was written, in the same panel", () => {
      renderWith(name, <ToolRunView />);
      fireEvent.click(row("Searched the Kolam registry"));
      expect(panel("Output").querySelector("pre")).toHaveTextContent('"title": "Data table"');
      fireEvent.click(row("Ran npx kolam add"));
      const lines = [...panel("Output").querySelectorAll("[data-slot=code-block-text]")];
      expect(lines.map((line) => line.textContent)).toEqual([
        "✔ Added data-table-01 to components/blocks",
        "✔ Added data-table and badge to components/ui",
        "! badge.tsx was already there. Your copy is kept.",
      ]);
    });

    it("shows — for a step with no output", () => {
      renderWith(name, <ToolRunView run={oneStep({})} />);
      expect(panel("Output").querySelector("pre")).toHaveTextContent(/^—$/);
    });

    it("copies a panel's own text, and its button reads Copied", async () => {
      const writeText = vi.fn(async () => {});
      vi.stubGlobal("navigator", { ...navigator, platform: "MacIntel", clipboard: { writeText } });
      renderWith(name, <ToolRunView />);
      fireEvent.click(row("Ran npx kolam add"));
      await act(async () => {
        fireEvent.click(within(panel("Input")).getByRole("button", { name: "Copy code" }));
      });
      expect(writeText).toHaveBeenCalledWith('{ "command": "npx kolam add data-table-01" }');
      expect(within(panel("Input")).getByRole("button", { name: "Copied" })).toBeVisible();
      expect(within(panel("Output")).getByRole("button", { name: "Copy code" })).toBeVisible();
    });

    it("folds output longer than 12 lines behind Show N more lines", () => {
      const output = Array.from({ length: 30 }, (_, index) => `line ${index + 1}`).join("\n");
      renderWith(name, <ToolRunView run={oneStep({ output })} />);
      const lines = () => panel("Output").querySelectorAll("[data-slot=code-block-line]");
      expect(lines()).toHaveLength(12);
      fireEvent.click(screen.getByRole("button", { name: "Show 18 more lines" }));
      expect(lines()).toHaveLength(30);
    });
  },
);

describe("US-AIC-08 JSON", () => {
  it("keeps short JSON on one line, indents long JSON and leaves text alone", () => {
    expect(jsonText({ a: [1, 2], b: "x\n]" })).toBe('{ "a": [1, 2], "b": "x\\n]" }');
    expect(jsonText('{"a":1}')).toBe('{ "a": 1 }');
    expect(jsonText({ text: "word ".repeat(30) })).toContain('{\n  "text"');
    expect(jsonText("[not json")).toBeNull();
    expect(jsonText("Done")).toBeNull();
  });
});
