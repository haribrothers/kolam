import { describe, expect, it } from "vitest";
import {
  aiDocsFiles,
  copyActions,
  copyPromptSample,
  previewOf,
} from "../components/docs/ai-docs-content";
import { copyPrompt } from "./copy-text";

describe("US-CLI-31 Point non-MCP tools to Markdown docs", () => {
  it("offers llms.txt, llms-full.txt and button.md, each linking its file", async () => {
    expect(await aiDocsFiles()).toEqual([
      { label: "llms.txt", url: "/llms.txt" },
      { label: "llms-full.txt", url: "/llms-full.txt" },
      { label: "button.md", url: "/docs/components/button.md" },
    ]);
  });

  it("previews the start of a file", () => {
    const text = Array.from({ length: 20 }, (_, i) => `line ${i + 1}`).join("\n");
    expect(previewOf(text, 3)).toBe("line 1\nline 2\nline 3\n…17 more lines");
    expect(previewOf("a\nb", 3)).toBe("a\nb");
  });

  it("explains Copy prompt and Copy as Markdown", () => {
    expect(copyActions).toEqual([
      {
        label: "Copy prompt",
        text: "A ready-made instruction with the install command and the files it adds.",
      },
      { label: "Copy as Markdown", text: "The whole page as Markdown, for any chat tool." },
    ]);
  });

  it("builds the pricing-02 prompt with its install command and file list", () => {
    const { prompt } = copyPromptSample();
    expect(prompt).toContain("npx kolamui add pricing-02");
    expect(prompt).toContain("- components/blocks/pricing-02.tsx");
    expect(prompt).toContain("- components/ui/segmented-control.tsx");
    expect(
      copyPrompt({ name: "button", title: "Button", kind: "component", files: ["a.tsx"] }),
    ).toContain('Add the Kolam component "Button" (button)');
  });
});
