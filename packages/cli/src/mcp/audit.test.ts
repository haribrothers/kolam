import { describe, expect, it } from "vitest";
import { findUnlabelledButtons } from "./audit";
import { readThemeTokens } from "./theme-tokens";

describe("findUnlabelledButtons", () => {
  it("finds an icon-only button with no accessible name", () => {
    const source = 'const a = 1;\nexport const X = () => <Button size="icon"><XIcon /></Button>;\n';
    expect(findUnlabelledButtons(source)).toEqual([{ line: 2, column: 24 }]);
  });

  it("accepts aria-label, title, aria-labelledby and screen-reader text", () => {
    for (const markup of [
      '<button aria-label="Close"><XIcon /></button>',
      '<button title="Close"><XIcon /></button>',
      '<button aria-labelledby="t"><XIcon /></button>',
      '<Button><XIcon /><span className="sr-only">Close</span></Button>',
      "<Button>Save</Button>",
    ]) {
      expect(findUnlabelledButtons(markup), markup).toEqual([]);
    }
  });

  it("skips buttons whose content or props come from expressions", () => {
    expect(findUnlabelledButtons("<Button>{label}</Button>")).toEqual([]);
    expect(findUnlabelledButtons('<Button {...props} size="icon" />')).toEqual([]);
    expect(findUnlabelledButtons("<Button onClick={() => a > b}><XIcon /></Button>")).toHaveLength(
      1,
    );
  });
});

describe("readThemeTokens", () => {
  it("reads light and dark values and resolves primitives", () => {
    const block = [
      "/* kolam:theme t */",
      ":root {",
      "  --k-stone-0: #ffffff;",
      "  --k-ink: #111111;",
      "}",
      ':where(:root, [data-mode="light"]) {',
      "  --background: var(--k-stone-0);",
      "}",
      ':where([data-mode="dark"]) {',
      "  --background: var(--k-ink);",
      "}",
      "@theme inline {",
      "  --color-background: var(--background);",
      "}",
      "/* kolam:theme end */",
    ].join("\n");
    expect(readThemeTokens(block)).toEqual({
      light: { background: "#ffffff" },
      dark: { background: "#111111" },
    });
  });
});
