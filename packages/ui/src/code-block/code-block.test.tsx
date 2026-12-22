import { readFileSync } from "node:fs";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { warmHighlighter } from "../../test/highlighter";
import { CodeBlock } from ".";
import { codeBlockStyles } from "./styles";

const save = `import { Button } from "@/components/ui/button";

export function Save() {
  return <Button variant="outline">Save changes</Button>;
}`;

const thirty = Array.from(
  { length: 30 },
  (_, index) => `const line${index + 1} = ${index + 1};`,
).join("\n");

beforeAll(() => warmHighlighter(), 120_000);
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const setup = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
const lines = (container: HTMLElement) => [
  ...container.querySelectorAll<HTMLElement>("[data-slot=code-block-line]"),
];

describe("US-CMP-51 code block", () => {
  it("shows the file name, line numbers in the comment colour and a tinted highlighted line", () => {
    const { container } = render(
      <CodeBlock title="save.tsx" language="tsx" code={save} lineNumbers highlight={[4]} />,
    );
    const header = container.querySelector("[data-slot=code-block-header]") as HTMLElement;
    expect(header).toHaveTextContent("save.tsx");
    expect(header.querySelector("svg")).not.toBeNull();
    const all = lines(container);
    expect(all).toHaveLength(5);
    const number = all[0]?.querySelector("[aria-hidden=true]") as HTMLElement;
    expect(number).toHaveTextContent("1");
    expect(number.className).toMatch(/text-code-comment/);
    expect(all[3]).toHaveAttribute("data-highlighted");
    expect(all[3]?.className).toMatch(/data-highlighted:bg-code-text\/10/);
    expect(all.filter((line) => line.hasAttribute("data-highlighted"))).toHaveLength(1);
  });

  it("sits on the code surface and takes every colour from the code tokens, with no hex values", () => {
    const { container } = render(<CodeBlock language="tsx" code={save} />);
    const root = container.querySelector("[data-slot=code-block]") as HTMLElement;
    expect(root.className).toMatch(/bg-code-surface/);
    expect(root.className).toMatch(/\[--shiki-token-keyword:var\(--code-keyword\)\]/);
    expect(root.className).toMatch(/\[--shiki-token-string:var\(--code-string\)\]/);
    for (const file of ["code-block.tsx", "styles.ts"]) {
      const source = readFileSync(new URL(file, import.meta.url), "utf8");
      expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    }
  });

  it("shows the code at once as plain text, then colours it with Shiki", async () => {
    const { container } = render(<CodeBlock language="tsx" code={save} />);
    expect(container.querySelector("pre")).toHaveTextContent(
      'import { Button } from "@/components/ui/button";',
    );
    expect(container.querySelector("[style]")).toBeNull();
    const keyword = await vi.waitFor(
      () => {
        const span = [...container.querySelectorAll<HTMLElement>("pre span[style]")].find(
          (element) => element.textContent === "import",
        );
        if (!span) throw new Error("not highlighted yet");
        return span;
      },
      // The highlighter is already loaded (warmHighlighter), so colouring takes a moment.
      { timeout: 5_000 },
    );
    expect(keyword.style.color).toBe("var(--shiki-token-keyword)");
  });

  it("keeps plain text for an unknown language", async () => {
    const { container } = render(<CodeBlock language="cobol" code="DISPLAY 'HELLO'." />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(50);
    });
    expect(container.querySelector("pre")).toHaveTextContent("DISPLAY 'HELLO'.");
    expect(container.querySelector("pre span[style]")).toBeNull();
  });

  it("copies the code, shows Copied with a check for 2 seconds and announces it politely", async () => {
    const user = setup();
    render(<CodeBlock title="save.tsx" code={save} />);
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    await user.click(screen.getByRole("button", { name: "Copy code" }));
    expect(writeText).toHaveBeenCalledWith(save);
    const button = await screen.findByRole("button", { name: "Copied" });
    expect(button.querySelector("svg")?.getAttribute("class")).toMatch(/text-code-success/);
    expect(screen.getByRole("status")).toHaveTextContent("Copied");
    act(() => vi.advanceTimersByTime(2100));
    expect(screen.getByRole("button", { name: "Copy code" })).toBeInTheDocument();
  });

  it("selects the code and says how to copy it when the clipboard refuses", async () => {
    const user = setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    render(<CodeBlock title="save.tsx" code={save} />);
    await user.click(screen.getByRole("button", { name: "Copy code" }));
    expect(screen.getByRole("status")).toHaveTextContent(
      /Couldn't copy\. The code is selected — press (⌘C|Ctrl\+C)\./,
    );
    expect(window.getSelection()?.toString()).toContain("export function Save()");
  });

  it("colours a terminal's prompts and ✔ ! ✖ markers, and copies only its commands", async () => {
    const user = setup();
    const output =
      "$ npx kolamui add dialog\n✔ Added dialog\n! button.tsx has local changes.\n✖ Couldn't reach the registry.";
    const { container } = render(<CodeBlock variant="terminal" code={output} />);
    const header = container.querySelector("[data-slot=code-block-header]") as HTMLElement;
    expect(header).toHaveTextContent("Terminal");
    const [prompt, success, warning, danger] = lines(container).map(
      (line) => line.querySelector("[data-slot=code-block-text] > span") as HTMLElement,
    );
    expect(prompt).toHaveTextContent("$");
    expect(prompt?.className).toMatch(/text-code-punctuation/);
    expect(success?.className).toMatch(/text-code-success/);
    expect(warning?.className).toMatch(/text-code-warning/);
    expect(danger?.className).toMatch(/text-code-danger/);
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    await user.click(screen.getByRole("button", { name: "Copy code" }));
    expect(writeText).toHaveBeenCalledWith("npx kolamui add dialog");
  });

  it("dims a terminal's # comment and leaves it out of the copy", async () => {
    const user = setup();
    const { container } = render(
      <CodeBlock
        variant="terminal"
        code={'$ npx kolamui icons use phosphor\n# kolam.json → "iconLibrary": "phosphor"'}
      />,
    );
    const comment = lines(container)[1]?.querySelector(
      "[data-slot=code-block-text] > span",
    ) as HTMLElement;
    expect(comment).toHaveTextContent('# kolam.json → "iconLibrary": "phosphor"');
    expect(comment.className).toMatch(/text-code-comment/);
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    await user.click(screen.getByRole("button", { name: "Copy code" }));
    expect(writeText).toHaveBeenCalledWith("npx kolamui icons use phosphor");
  });

  it("colours diff lines by their sign and keeps every sign", () => {
    const change =
      '@@ -4,3 +4,3 @@\n-  accent: "#E0502A",\n+  accent: "#E8A317",\n   radius: "md",';
    const { container } = render(
      <CodeBlock variant="diff" title="themes/kolam.json" code={change} />,
    );
    const texts = lines(container).map(
      (line) => line.querySelector("[data-slot=code-block-text]") as HTMLElement,
    );
    expect(texts[0]?.className).toMatch(/text-code-comment/);
    expect(texts[1]?.className).toMatch(/text-code-danger/);
    expect(texts[1]).toHaveTextContent(/^-/);
    expect(texts[2]?.className).toMatch(/text-code-success/);
    expect(texts[2]).toHaveTextContent(/^\+/);
    expect(texts[3]?.className).not.toMatch(/text-code-(danger|success|comment)/);
  });

  it("moves between tabs with the arrow keys and copies the shown tab", async () => {
    const user = setup();
    render(
      <CodeBlock
        variant="terminal"
        tabs={[
          { label: "pnpm", code: "$ pnpm dlx kolamui add code-block" },
          { label: "npm", code: "$ npx kolamui add code-block" },
          { label: "yarn", code: "$ yarn dlx kolamui add code-block" },
          { label: "bun", code: "$ bunx kolamui add code-block" },
        ]}
      />,
    );
    const pnpm = screen.getByRole("tab", { name: "pnpm" });
    expect(pnpm).toHaveAttribute("aria-selected", "true");
    await user.click(pnpm);
    await user.keyboard("{ArrowRight}");
    const npm = screen.getByRole("tab", { name: "npm" });
    expect(npm).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("npx kolamui add code-block");
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    await user.click(screen.getByRole("button", { name: "Copy code" }));
    expect(writeText).toHaveBeenCalledWith("npx kolamui add code-block");
  });

  it("shows 12 of 30 lines with Show 18 more lines, then every line", async () => {
    const user = setup();
    const { container } = render(<CodeBlock language="ts" code={thirty} />);
    expect(lines(container)).toHaveLength(12);
    const more = screen.getByRole("button", { name: "Show 18 more lines" });
    expect(more).toHaveAttribute("aria-expanded", "false");
    await user.click(more);
    expect(lines(container)).toHaveLength(30);
    expect(screen.getByRole("button", { name: "Show fewer lines" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("scrolls long lines sideways and takes focus, or wraps them", () => {
    const long = `const message = "${"a very long line ".repeat(20)}";`;
    const { container, rerender } = render(<CodeBlock code={long} />);
    const pre = container.querySelector("pre") as HTMLElement;
    expect(pre).toHaveAttribute("tabindex", "0");
    expect(pre.className).toMatch(/overflow-x-auto/);
    expect(pre.className).toMatch(/whitespace-pre(?!-)/);
    rerender(<CodeBlock code={long} wrap />);
    expect((container.querySelector("pre") as HTMLElement).className).toMatch(
      /whitespace-pre-wrap/,
    );
  });

  it("has no accessibility violations in its variants", async () => {
    const { container } = render(
      <div>
        <CodeBlock title="save.tsx" language="tsx" code={save} lineNumbers highlight={[4]} />
        <CodeBlock variant="terminal" code="$ npx kolamui init" />
        <CodeBlock variant="diff" code={"-a\n+b"} />
        <CodeBlock code={thirty} />
        <CodeBlock
          tabs={[
            { label: "npm", code: "npm i" },
            { label: "pnpm", code: "pnpm i" },
          ]}
        />
      </div>,
    );
    expect((await axe(container)).violations).toEqual([]);
    expect(within(container).getAllByRole("button", { name: "Copy code" })).toHaveLength(5);
  });

  it("styles both sizes", () => {
    expect(codeBlockStyles({ size: "sm" }).pre()).toMatch(/text-xs/);
    expect(codeBlockStyles({ size: "md" }).pre()).toMatch(/text-\[0\.8125rem\]/);
  });

  it("keeps code and its Copy button left to right inside a right-to-left page", () => {
    const { container } = render(
      <div dir="rtl">
        <CodeBlock code={save} />
        <CodeBlock title="save.tsx" code={save} />
      </div>,
    );
    const [plain, titled] = container.querySelectorAll<HTMLElement>("[data-slot=code-block]");
    for (const block of [plain, titled]) {
      expect(block?.querySelector("pre")?.closest("[dir]")).toHaveAttribute("dir", "ltr");
    }
    // Without a header Copy sits past the end of the first line, so it follows the code.
    expect(plain?.querySelector("button")?.closest("[dir]")).toHaveAttribute("dir", "ltr");
    // The header belongs to the page and mirrors with it.
    expect(
      titled?.querySelector("[data-slot=code-block-header]")?.closest("[dir]"),
    ).toHaveAttribute("dir", "rtl");
  });
});
