import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { type ComponentDoc, readComponentDocs } from "../src/component-docs.ts";
import { componentMarkdown } from "../src/component-markdown.ts";

const uiRoot = fileURLToPath(new URL("../../ui/", import.meta.url));
const uiSrc = path.join(uiRoot, "src");

let docs: ComponentDoc[];
beforeAll(async () => {
  docs = await readComponentDocs(uiSrc);
}, 60_000);

const doc = (name: string) => {
  const found = docs.find((candidate) => candidate.name === name);
  if (!found) throw new Error(`no docs for ${name}`);
  return found;
};

/** The source a component's classes come from: its own folder and the shared control classes. */
async function sourceOf(name: string): Promise<string> {
  const folder = path.join(uiSrc, name);
  const files = (await readdir(folder)).filter((file) => /\.(ts|tsx)$/.test(file));
  const texts = await Promise.all(files.map((file) => readFile(path.join(folder, file), "utf8")));
  const shared = await readFile(path.join(uiRoot, "system/control.ts"), "utf8");
  return [...texts, shared].join("\n");
}

const fields = [
  "input",
  "textarea",
  "select",
  "combobox",
  "number-field",
  "time-picker",
  "tags-input",
  "phone-input",
  "input-group",
  "time-zone-select",
  "color-picker",
];

describe("US-TOK-13 each component's docs list the tokens its surface reads", () => {
  it("lists the button's depth, border, weight and state layer tokens", () => {
    expect(doc("button").tokens).toEqual(
      expect.arrayContaining([
        "--button-shadow",
        "--button-press-shadow",
        "--button-border-width",
        "--border-width-control",
        "--button-weight",
        "--state-hover-opacity",
        "--state-press-opacity",
      ]),
    );
  });

  it("lists the --field-* tokens on all eleven fields", () => {
    for (const name of fields) {
      expect(doc(name).tokens, name).toEqual(
        expect.arrayContaining([
          "--field-radius",
          "--field-border-width",
          "--field-border-color",
          "--field-bg",
          "--field-shadow",
          "--field-focus-halo",
        ]),
      );
    }
  });

  it("lists the card, overlay, dialog and tabs tokens", () => {
    expect(doc("card").tokens).toEqual(
      expect.arrayContaining(["--card-shadow", "--card-filter", "--card-border-width"]),
    );
    expect(doc("popover").tokens).toEqual(
      expect.arrayContaining(["--overlay-shadow", "--overlay-filter", "--overlay-bg"]),
    );
    expect(doc("dialog").tokens).toContain("--dialog-radius");
    expect(doc("tabs").tokens).toEqual(
      expect.arrayContaining(["--tabs-selected-shadow", "--tabs-indicator"]),
    );
  });

  it("names only tokens the component's classes read", async () => {
    for (const component of docs) {
      if (!component.tokens) continue;
      const source = await sourceOf(component.name);
      for (const token of component.tokens) {
        expect(source, `${component.name} reads ${token}`).toContain(`var(${token}`);
      }
    }
  });

  it("adds a Tokens section to the component's Markdown", () => {
    const markdown = componentMarkdown(doc("button"));
    expect(markdown).toContain("## Tokens");
    expect(markdown).toContain("- `--button-shadow`");
    expect(markdown.indexOf("## Tokens")).toBeLessThan(markdown.indexOf("## Accessibility"));
  });
});
