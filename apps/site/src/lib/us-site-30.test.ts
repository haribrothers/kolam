import { describe, expect, it } from "vitest";
import { fixtureThemeCss, loadFixture } from "./playground/fixtures";
import { previewFiles } from "./playground/preview";
import {
  addItems,
  buildSandbox,
  editedItemFiles,
  findThemeBlock,
  itemPackages,
  replaceThemeBlock,
  resolveItems,
  type Sandbox,
  switchPrimitives,
  switchTheme,
  updateKolamJson,
} from "./playground/sandbox";

const kolamCss = fixtureThemeCss("kolam", "#111111");
const turmericCss = fixtureThemeCss("turmeric", "#d97706");

async function starter(primitives: "base-ui" | "radix" = "base-ui") {
  const items = await resolveItems(["button", "dialog", "field", "input"], loadFixture);
  return {
    items,
    sandbox: buildSandbox({ items, primitives, theme: "kolam", themeCss: kolamCss }),
  };
}

const kolamJsonOf = (sandbox: Sandbox) => JSON.parse(sandbox.files["kolam.json"] ?? "");

describe("US-SITE-30 Switch primitives and theme, add components, reset in the playground", () => {
  it("swaps every component file to its Radix variant and records it, leaving App.tsx alone", async () => {
    const { sandbox, items } = await starter();
    const edited = {
      ...sandbox,
      files: { ...sandbox.files, "App.tsx": "export default () => null\n" },
    };
    const radix = switchPrimitives(edited, items, "radix");
    expect(radix.primitives).toBe("radix");
    expect(kolamJsonOf(radix).primitives).toBe("radix");
    expect(radix.files["components/ui/button.tsx"]).toBe("// button: Radix\n");
    expect(radix.files["components/ui/dialog.tsx"]).toBe("// dialog: Radix\n");
    // An item without a Radix variant keeps its one file.
    expect(radix.files["components/ui/label.tsx"]).toBe("// label: Base UI\n");
    expect(radix.files["App.tsx"]).toBe("export default () => null\n");
    expect(radix.files["globals.css"]).toBe(sandbox.files["globals.css"]);
    expect(Object.keys(radix.files).sort()).toEqual(Object.keys(sandbox.files).sort());

    const back = switchPrimitives(radix, items, "base-ui");
    expect(back.files["components/ui/button.tsx"]).toBe("// button: Base UI\n");
    expect(kolamJsonOf(back).primitives).toBe("base-ui");
  });

  it("lists edited component files, so switching primitives can warn first", async () => {
    const { sandbox, items } = await starter();
    expect(editedItemFiles(sandbox, items)).toEqual([]);
    const edited = {
      ...sandbox,
      files: {
        ...sandbox.files,
        "App.tsx": "changed",
        "components/ui/button.tsx": "// my button\n",
      },
    };
    // App.tsx is the person's own file and never replaced, so it isn't listed.
    expect(editedItemFiles(edited, items)).toEqual(["components/ui/button.tsx"]);
    const radix = await starter("radix");
    expect(editedItemFiles(radix.sandbox, radix.items)).toEqual([]);
  });

  it("puts the chosen theme's tokens into globals.css and its id into kolam.json", async () => {
    const { sandbox } = await starter();
    const around = `${sandbox.files["globals.css"]}\n.mine { color: red; }\n`;
    const turmeric = switchTheme(
      { ...sandbox, files: { ...sandbox.files, "globals.css": around } },
      "turmeric",
      turmericCss,
    );
    expect(turmeric.theme).toBe("turmeric");
    expect(kolamJsonOf(turmeric).theme).toBe("turmeric");
    const css = turmeric.files["globals.css"] ?? "";
    expect(css).toContain("--color-primary: #d97706;");
    expect(css).not.toContain("#111111");
    // What the person added around the theme block stays.
    expect(css).toContain(".mine { color: red; }");
    expect(findThemeBlock(css)?.theme).toBe("turmeric");
    // The preview gets the new stylesheet.
    const files = previewFiles(turmeric, { items: [], versions: {}, mode: "light" });
    expect(files["/kolam-preview/settings.ts"]?.code).toContain("#d97706");
  });

  it("adds a theme block after Tailwind's import when globals.css lost its own", () => {
    const css = replaceThemeBlock('@import "tailwindcss";\nbody { margin: 0 }\n', turmericCss);
    expect(css.startsWith('@import "tailwindcss";\n\n/* kolam:theme turmeric */')).toBe(true);
    expect(css).toContain("body { margin: 0 }");
    expect(replaceThemeBlock("body {}", "no block here")).toBe("body {}");
  });

  it("keeps the rest of an edited kolam.json, and rewrites one that isn't JSON", () => {
    const text = `${JSON.stringify({ primitives: "base-ui", theme: "kolam", iconLibrary: "custom" })}\n`;
    expect(JSON.parse(updateKolamJson(text, { primitives: "radix", theme: "kolam" }))).toEqual({
      primitives: "radix",
      theme: "kolam",
      iconLibrary: "custom",
    });
    expect(
      JSON.parse(updateKolamJson("{ oops", { primitives: "radix", theme: "peacock" })),
    ).toMatchObject({
      primitives: "radix",
      theme: "peacock",
      style: "flat",
    });
  });

  it("adds a component with everything it uses, skipping what the sandbox holds", async () => {
    const { sandbox } = await starter();
    const added = await resolveItems(["alert-dialog"], loadFixture, sandbox.items);
    expect(added.map((item) => item.name)).toEqual(["alert-dialog"]);
    const withPicker = await resolveItems(["date-picker"], loadFixture, sandbox.items);
    expect(withPicker.map((item) => item.name)).toEqual(["date-picker", "calendar"]);

    const next = addItems(sandbox, withPicker);
    expect(next.items).toEqual([...sandbox.items, "date-picker", "calendar"]);
    expect(next.files["components/ui/date-picker.tsx"]).toBe("// date-picker: Base UI\n");
    expect(next.files["components/ui/calendar.tsx"]).toBe("// calendar: Base UI\n");
    expect(itemPackages(withPicker, "base-ui")).toEqual(["@base-ui/react", "date-fns"]);
    const deps = JSON.parse(
      previewFiles(next, { items: withPicker, versions: {}, mode: "light" })["/package.json"]
        ?.code ?? "",
    ).dependencies;
    expect(deps).toHaveProperty("date-fns");
  });

  it("never overwrites an edited file when something added uses it", async () => {
    const { sandbox } = await starter();
    const edited = {
      ...sandbox,
      files: { ...sandbox.files, "components/ui/button.tsx": "// mine\n" },
    };
    const button = await loadFixture("button");
    const next = addItems(edited, [button]);
    expect(next.files["components/ui/button.tsx"]).toBe("// mine\n");
    expect(next.items.filter((name) => name === "button")).toHaveLength(1);
  });

  it("adds a Radix sandbox's components in their Radix variant", async () => {
    const { sandbox } = await starter("radix");
    const next = addItems(sandbox, await resolveItems(["calendar"], loadFixture, sandbox.items));
    expect(next.files["components/ui/calendar.tsx"]).toBe("// calendar: Radix\n");
    expect(itemPackages([await loadFixture("calendar")], "radix")).toEqual([
      "date-fns",
      "radix-ui",
    ]);
  });

  it("refuses Pro items", async () => {
    await expect(resolveItems(["pro-chart"], loadFixture)).rejects.toThrow(
      "Pro chart isn't offered in the playground.",
    );
  });

  it("resets to exactly the starter files", async () => {
    const first = await starter();
    const changed = addItems(
      switchTheme(switchPrimitives(first.sandbox, first.items, "radix"), "turmeric", turmericCss),
      await resolveItems(["calendar"], loadFixture, first.sandbox.items),
    );
    expect(changed.files).not.toEqual(first.sandbox.files);
    const again = await starter();
    expect(again.sandbox).toEqual(first.sandbox);
  });
});
