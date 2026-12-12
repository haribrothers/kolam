// @vitest-environment node
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readComponentDocs } from "@internal/registry-build/component-docs";
import { exampleControls } from "@internal/ui/controls";
import { playgrounds } from "@internal/ui/playgrounds";
import type { DemoControl } from "@internal/ui/system/demo-controls";
import { type ComponentType, createElement, isValidElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  captionText,
  exampleValues,
  playgroundControls,
  playgroundProps,
  propsFromSearch,
  showsSingleInstance,
  tunedExample,
} from "./components/example-props";
import {
  documentedRange,
  generatedControls,
  generatedExampleControls,
  namedUnions,
  notAdjustable,
  previewIcons,
} from "./components/generated-controls";
import { withIcons } from "./components/preview-icons";
import { parseValue } from "./live-playground/controls";

const uiSrc = fileURLToPath(new URL("../../../../packages/ui/src/", import.meta.url));
const docs = (await readComponentDocs(uiSrc)).filter((doc) => !doc.family);
const pascal = (name: string) =>
  name.replace(/(^|-)([a-z0-9])/g, (_, __: string, c: string) => c.toUpperCase());
const doc = (name: string) => {
  const found = docs.find((candidate) => candidate.name === name);
  if (!found) throw new Error(`no docs for ${name}`);
  return found;
};

/** A default example's Props controls as its page builds them, with its playground's defaults. */
const tunedFor = (name: string) =>
  tunedExample(
    exampleControls[name]?.default,
    generatedExampleControls(name, doc(name).props, playgrounds[name]?.defaults),
  );

/** Every component whose default example has Props controls, with them. */
const tunable = docs.flatMap((entry) => {
  const tuned = tunedFor(entry.name);
  return tuned ? [{ name: entry.name, tuned }] : [];
});

/** A value of the control other than its default. */
function otherValue(control: DemoControl): string | number | boolean {
  switch (control.control) {
    case "toggle":
      return !control.default;
    case "select": {
      const option = control.options.find((choice) => choice.value !== control.default);
      if (!option) throw new Error(`${control.prop} has one option`);
      return option.value;
    }
    case "text":
      return control.default === "Changed" ? "Changed again" : "Changed";
    case "number": {
      const up = control.default + control.step <= control.max;
      const next = up ? control.default + control.step : control.default - control.step;
      return Math.round(next * 100) / 100;
    }
    case "slider":
      return control.default === control.min ? control.max : control.min;
  }
}

/**
 * Renders one component's single-instance render, its playground or else its default example,
 * with the root component recorded, and gives the props of each root instance.
 */
async function rootInstances(name: string, props: Record<string, unknown>) {
  const root = pascal(name);
  const seen: Record<string, unknown>[] = [];
  vi.resetModules();
  vi.doMock(path.join(uiSrc, name, "index.ts"), async (importOriginal) => {
    const actual = await importOriginal<Record<string, unknown>>();
    const Root = actual[root] as ComponentType<Record<string, unknown>>;
    const Recorded = (own: Record<string, unknown>) => {
      seen.push(own);
      return createElement(Root, own);
    };
    return { ...actual, [root]: Recorded };
  });
  const file = playgrounds[name] ? `${name}.playground.tsx` : `${name}.demo.tsx`;
  const module = (await import(path.join(uiSrc, name, file))) as Record<
    string,
    ComponentType<Record<string, unknown>>
  >;
  const Render = module[playgrounds[name] ? `${root}Playground` : `${root}Demo`];
  if (!Render) throw new Error(`${file} exports no single-instance render`);
  renderToStaticMarkup(createElement(Render, props));
  vi.doUnmock(path.join(uiSrc, name, "index.ts"));
  return seen;
}

describe("US-CMP-42 One instance when props change (D-204)", () => {
  it("gives every component with Props controls a single-instance render", async () => {
    expect(tunable.length).toBeGreaterThan(60);
    for (const { name } of tunable) {
      if (playgrounds[name]) continue;
      // No playground: the default example is already one instance, and keeps showing it.
      expect((await rootInstances(name, {})).length, name).toBe(1);
    }
  }, 120_000);

  it("names each playground after its component and starts it from the example's own text", () => {
    for (const [name, playground] of Object.entries(playgrounds)) {
      expect(doc(name), name).toBeDefined();
      for (const [prop, value] of Object.entries(playground.defaults)) {
        const control = tunedFor(name)?.controls.find((candidate) => candidate.prop === prop);
        expect(control?.default, `${name}.${prop}`).toBe(value);
      }
    }
  });

  it.each(tunable.map((entry) => [entry.name, entry.tuned] as const))(
    "shows exactly one %s with the chosen prop once one changes",
    async (name, tuned) => {
      const controls = playgroundControls(tuned.controls);
      const generated = new Set(tuned.generatedProps ?? []);
      for (const control of tuned.controls) {
        const value = otherValue(control);
        const label = `${name}: ${control.prop}=${String(value)}`;
        const search = { [`p.${control.prop}`]: String(value) };
        const values = exampleValues(tuned, controls, search);
        expect(values[control.prop], label).toBe(value);
        const props = withIcons(
          controls,
          playgroundProps(playgrounds[name]?.defaults ?? {}, values),
        );
        const instances = await rootInstances(name, props);
        expect(instances.length, label).toBe(1);
        // A generated prop lands on the root itself; a declared one, such as a Field option,
        // on the element around it.
        if (generated.has(control.prop)) {
          const given = instances[0]?.[control.prop];
          if (control.control === "select" && control.icon)
            expect(isValidElement(given)).toBe(true);
          else expect(given, label).toBe(value);
        }
      }
    },
    60_000,
  );

  it("swaps to one instance on a default example with a playground once any prop changed", () => {
    expect(showsSingleInstance("default", true, { variant: "outline" })).toBe(true);
    expect(showsSingleInstance("default", true, {})).toBe(false);
    expect(showsSingleInstance("with-icons", true, { variant: "outline" })).toBe(false);
    expect(showsSingleInstance("default", false, { variant: "outline" })).toBe(false);
  });
});

describe("US-CMP-42 Icon, text and number controls, and the props not adjustable (D-204)", () => {
  it("offers Button Variant, Size, Loading, Start icon, End icon and Label, and names render and onClick", () => {
    const tuned = tunedFor("button");
    expect(tuned?.controls.map((control) => control.label)).toEqual([
      "Variant",
      "Size",
      "Loading",
      "Start icon",
      "End icon",
      "Label",
    ]);
    const label = tuned?.controls.at(-1);
    expect(label).toMatchObject({ prop: "children", control: "text", default: "Default" });
    expect(notAdjustable("button", doc("button").props, tuned?.controls ?? [])).toEqual([
      "render",
      "asChild",
      "onClick",
    ]);
  });

  it("names every prop on a Props table that has no control, so each is one or the other", () => {
    for (const { name, tuned } of tunable) {
      const named = notAdjustable(name, doc(name).props, tuned.controls);
      const offered = new Set(tuned.controls.map((control) => control.prop));
      for (const prop of doc(name).props) {
        expect(offered.has(prop.name) !== named.includes(prop.name), `${name}.${prop.name}`).toBe(
          true,
        );
      }
    }
  });

  it("gives icon slots a select of None, Arrow right, Plus, Download, Check and Search", () => {
    const [icon] = generatedControls("sample", [
      { name: "endIcon", type: "ReactNode", required: false },
    ]);
    expect(icon).toMatchObject({ control: "select", default: "none", icon: true });
    expect(icon?.control === "select" && icon.options.map((option) => option.label)).toEqual([
      "None",
      "Arrow right",
      "Plus",
      "Download",
      "Check",
      "Search",
    ]);
    expect(tunedFor("empty-state")?.controls.some((control) => control.prop === "icon")).toBe(true);
  });

  it("gives text props a text field at the example's own text, and leaves names and ids out", () => {
    const controls = generatedControls(
      "sample",
      [
        { name: "title", type: "ReactNode", required: true },
        { name: "placeholder", type: "string", default: '"Search"', required: false },
        { name: "emptyMessage", type: "ReactNode", default: "'No results'", required: false },
        { name: "name", type: "string", required: false },
        { name: "id", type: "string", required: false },
        { name: "aria-label", type: "string", required: false },
      ],
      { title: "No invoices yet" },
    );
    expect(controls.map((control) => [control.prop, control.default])).toEqual([
      ["title", "No invoices yet"],
      ["placeholder", "Search"],
      ["emptyMessage", "No results"],
    ]);
    expect(controls[0]).toMatchObject({ control: "text", max: 80 });
    // A long text content reads as Text, a short one as Label.
    expect(tunedFor("alert")?.controls.find((c) => c.prop === "children")?.label).toBe("Text");
    expect(tunedFor("badge")?.controls.find((c) => c.prop === "children")?.label).toBe("Label");
  });

  it("reads a named union, such as AvatarSize, as the values its source declares", async () => {
    const { readFile } = await import("node:fs/promises");
    for (const [type, values] of Object.entries(namedUnions)) {
      const owner = docs.find((entry) => entry.props.some((prop) => prop.type === type));
      expect(owner, type).toBeDefined();
      const source = await readFile(path.join(uiSrc, owner?.name ?? "", "styles.ts"), "utf8");
      const declared = new RegExp(`export type ${type} = ([^;]+);`).exec(source)?.[1];
      expect(declared, type).toBe(values.map((value) => `"${value}"`).join(" | "));
    }
    expect(tunedFor("avatar")?.controls.find((c) => c.prop === "size")?.default).toBe("lg");
  });

  it("gives number props a number field, bounded by the documented range where there is one", () => {
    expect(documentedRange("How much is done, from 0 to 100.")).toEqual([0, 100]);
    expect(documentedRange("0–100 while uploading")).toEqual([0, 100]);
    expect(documentedRange("The line width of stroke packs, from 1 to 3.")).toEqual([1, 3]);
    expect(documentedRange("Milliseconds before it opens.")).toBeUndefined();
    const progress = tunedFor("progress")?.controls.find((control) => control.prop === "value");
    expect(progress).toMatchObject({ control: "number", default: 64, min: 0, max: 100, step: 1 });
    const stroke = tunedFor("icon")?.controls.find((control) => control.prop === "strokeWidth");
    expect(stroke).toMatchObject({ control: "number", default: 2, min: 1, max: 3 });
    // No documented range: from 0 to four times the start, at least 100.
    const delay = tunedFor("tooltip")?.controls.find((control) => control.prop === "delay");
    expect(delay).toMatchObject({ control: "number", default: 600, min: 0, max: 2400 });
    // A required number is adjustable where the playground starts it, as the meter's value.
    expect(tunedFor("meter")?.controls.find((c) => c.prop === "value")?.default).toBe(7);
  });
});

describe("US-CMP-42 Props from the preview route are parsed safely (D-204)", () => {
  const button = playgroundControls(tunedFor("button")?.controls ?? []);
  const control = (prop: string) => {
    const found = button.find((candidate) => candidate.prop === prop);
    if (!found) throw new Error(prop);
    return found;
  };

  it("takes an icon by its name from the short list only", () => {
    expect(parseValue(control("startIcon"), "plus")).toBe("plus");
    expect(parseValue(control("startIcon"), "<script>")).toBeUndefined();
    expect(parseValue(control("startIcon"), "constructor")).toBeUndefined();
    expect(propsFromSearch(button, { "p.startIcon": "evil" }).startIcon).toBe("none");
    for (const icon of previewIcons)
      expect(parseValue(control("startIcon"), icon.value)).toBe(icon.value);
  });

  it("takes text as plain text on one line, up to its length", () => {
    const label = control("children");
    expect(parseValue(label, "Save changes")).toBe("Save changes");
    expect(parseValue(label, "<b>bold</b>")).toBe("<b>bold</b>");
    expect(parseValue(label, "two\nlines")).toBeUndefined();
    expect(parseValue(label, "x".repeat(81))).toBeUndefined();
    expect(parseValue(label, "  ")).toBeUndefined();
  });

  it("takes a number within its range and on its steps", () => {
    const value = playgroundControls(tunedFor("progress")?.controls ?? []).find(
      (candidate) => candidate.prop === "value",
    );
    if (!value) throw new Error("progress value");
    expect(parseValue(value, "40")).toBe(40);
    expect(parseValue(value, "101")).toBeUndefined();
    expect(parseValue(value, "-1")).toBeUndefined();
    expect(parseValue(value, "4.5")).toBeUndefined();
    expect(parseValue(value, "1e2")).toBeUndefined();
    expect(parseValue(value, "NaN")).toBeUndefined();
  });

  it("swaps an icon's name for its element, and leaves None and unknown names out", () => {
    const props = withIcons(button, { startIcon: "plus", endIcon: "none", variant: "outline" });
    expect(isValidElement(props.startIcon)).toBe(true);
    expect("endIcon" in props).toBe(false);
    expect(props.variant).toBe("outline");
    expect("startIcon" in withIcons(button, { startIcon: "__proto__" })).toBe(false);
  });

  it("writes icons as elements and text as content in the caption", () => {
    const tuned = tunedFor("button");
    if (!tuned) throw new Error("Button has controls");
    expect(captionText(tuned, { variant: "outline", startIcon: "plus", children: "Save" })).toBe(
      '<Button variant="outline" startIcon={<PlusIcon />}>Save</Button>',
    );
    expect(captionText(tuned, { endIcon: "arrow-right" })).toBe(
      "<Button endIcon={<ArrowRightIcon />}>",
    );
    const alert = tunedFor("alert");
    if (!alert) throw new Error("Alert has controls");
    expect(captionText(alert, { title: 'Say "hi"' })).toBe('<Alert title={"Say \\"hi\\""}>');
  });
});
