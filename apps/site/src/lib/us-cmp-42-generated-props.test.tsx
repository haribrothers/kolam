// @vitest-environment node
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readComponentDocs } from "@internal/registry-build/component-docs";
import { exampleControls } from "@internal/ui/controls";
import { playgrounds } from "@internal/ui/playgrounds";
import type { DemoControl } from "@internal/ui/system/demo-controls";
import { type ComponentType, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  captionText,
  changedProps,
  exampleValues,
  playgroundControls,
  tunedExample,
} from "./components/example-props";
import {
  generatedControls,
  generatedExampleControls,
  skippedFor,
} from "./components/generated-controls";

const uiSrc = fileURLToPath(new URL("../../../../packages/ui/src/", import.meta.url));
const docs = (await readComponentDocs(uiSrc)).filter((doc) => !doc.family);
const pascal = (name: string) =>
  name.replace(/(^|-)([a-z0-9])/g, (_, __: string, c: string) => c.toUpperCase());

/**
 * The components whose default example gets generated controls, each with the ones it gets: all
 * of them, or those its own declared controls leave out.
 */
const generated = docs.flatMap((doc) => {
  const tuned = tunedExample(
    exampleControls[doc.name]?.default,
    generatedExampleControls(doc.name, doc.props, playgrounds[doc.name]?.defaults),
  );
  const props = new Set(tuned?.generatedProps ?? []);
  // Choices and switches; text, numbers and icons are set on the single instance instead.
  const controls =
    tuned?.controls.filter(
      (control) =>
        props.has(control.prop) &&
        (control.control === "toggle" || (control.control === "select" && !control.icon)),
    ) ?? [];
  return controls.length > 0 ? [{ name: doc.name, controls }] : [];
});

/** The ten form controls whose default example sits in a Field with Field's options. */
const formControls = [
  "autocomplete",
  "combobox",
  "input",
  "input-group",
  "native-select",
  "number-field",
  "phone-input",
  "select",
  "tags-input",
  "textarea",
];

/** A value of the control other than its default. */
function otherValue(control: DemoControl): string | number | boolean {
  if (control.control === "toggle") return !control.default;
  if (control.control === "select") {
    const option = control.options.find((choice) => choice.value !== control.default);
    if (option) return option.value;
  }
  throw new Error(`${control.prop} has no other value`);
}

describe("US-CMP-42 Props controls generated from a component's typed props", () => {
  const button = docs.find((doc) => doc.name === "button");

  it("gives Button Variant (6), Size (4) and Loading, each at its documented default", () => {
    const controls = playgroundControls(generatedControls("button", button?.props ?? []));
    expect(controls.map((control) => control.label).slice(0, 3)).toEqual([
      "Variant",
      "Size",
      "Loading",
    ]);
    const [variant, size, loading] = controls;
    expect(variant?.control === "select" && variant.options.length).toBe(6);
    expect(variant?.control === "select" && variant.appearance).toBe("select");
    expect(variant?.default).toBe("default");
    expect(size?.control === "select" && size.options.length).toBe(4);
    expect(size?.control === "select" && size.appearance).toBe("segmented");
    expect(size?.default).toBe("md");
    expect(loading).toMatchObject({ control: "toggle", default: false });
  });

  it("skips content, function, object, required and undocumented props", () => {
    const controls = generatedControls("sample", [
      { name: "tone", type: '"a" | "b"', default: '"a"', required: false },
      { name: "kind", type: '"a" | "b"', required: false },
      { name: "level", type: '"a" | "b"', default: '"a"', required: true },
      { name: "icon", type: "ReactNode", required: false },
      { name: "render", type: "ReactElement", required: false },
      { name: "onPick", type: "(value: string) => void", required: false },
      { name: "data", type: "{ id: string }[]", required: false },
      { name: "count", type: "number", default: "3", required: false },
      { name: "open", type: "boolean", required: false },
      { name: "flat", type: "boolean", required: false },
    ]);
    // The icon slot and the number get an icon select and a number field (D-204).
    expect(controls.map((control) => control.prop)).toEqual(["tone", "icon", "count", "flat"]);
  });

  it("leaves the Props group out where no prop can be set", () => {
    const kbd = docs.find((doc) => doc.name === "kbd");
    expect(generatedExampleControls("kbd", kbd?.props ?? [])).toBeUndefined();
  });

  it("keeps a hand-written example's controls: Field declares its own and needs none generated", () => {
    expect(exampleControls.field?.default).toBeDefined();
    expect(generated.some((entry) => entry.name === "field")).toBe(false);
  });

  it.each(formControls)(
    "offers Field's options on the %s default example, then the control's own props",
    (name) => {
      const doc = docs.find((candidate) => candidate.name === name);
      const declared = exampleControls[name]?.default;
      expect(declared?.caption, name).toMatch(/^<Field label="[^"]+">$/);
      const tuned = tunedExample(declared, generatedExampleControls(name, doc?.props ?? []));
      const props = tuned?.controls.map((control) => control.prop) ?? [];
      expect(props.slice(0, 4), name).toEqual([
        "labelPlacement",
        "required",
        "description",
        "error",
      ]);
      // The rest are the control's own, each once, none of them a Field option again.
      expect(new Set(props).size, name).toBe(props.length);
      expect(tuned?.generatedProps ?? [], name).toEqual(props.slice(4));
    },
  );

  it("merges declared and generated controls: Field's props everywhere, the control's once changed", () => {
    const input = docs.find((doc) => doc.name === "input");
    const tuned = tunedExample(
      exampleControls.input?.default,
      generatedExampleControls("input", input?.props ?? []),
    );
    if (!tuned) throw new Error("Input has controls");
    const controls = playgroundControls(tuned.controls);
    expect(tuned.generatedProps).toContain("size");
    expect(exampleValues(tuned, controls, {})).toEqual({
      labelPlacement: "above",
      required: false,
      description: true,
      error: false,
    });
    expect(
      exampleValues(tuned, controls, { "p.size": "sm", "p.labelPlacement": "floating" }),
    ).toEqual({
      labelPlacement: "floating",
      required: false,
      description: true,
      error: false,
      size: "sm",
    });
    // The caption writes the control's props on its own element, inside Field's.
    expect(captionText(tuned, { labelPlacement: "floating" })).toBe(
      '<Field label="Email" labelPlacement="floating" description="…">',
    );
    expect(captionText(tuned, { size: "sm" })).toBe(
      '<Field label="Email" description="…"> <Input size="sm">',
    );
  });

  it("names every component exclusion with its reason, for a prop the component has", () => {
    for (const [name, props] of Object.entries(skippedFor)) {
      const doc = docs.find((candidate) => candidate.name === name);
      expect(doc, name).toBeDefined();
      for (const [prop, reason] of Object.entries(props)) {
        expect(
          doc?.props.some((candidate) => candidate.name === prop),
          `${name}.${prop}`,
        ).toBe(true);
        expect(reason.length, `${name}.${prop}`).toBeGreaterThan(10);
      }
    }
  });

  it('writes the changed props into the caption, as <Button variant="outline" size="sm">', () => {
    const example = generatedExampleControls("button", button?.props ?? []);
    if (!example) throw new Error("Button has generated controls");
    expect(captionText(example, {})).toBe("<Button>");
    expect(captionText(example, { variant: "outline", size: "sm" })).toBe(
      '<Button variant="outline" size="sm">',
    );
    const controls = playgroundControls(example.controls);
    expect(changedProps(controls, { variant: "default", size: "sm" })).toEqual({ size: "sm" });
  });

  // Each default example must hand every generated prop to its root component, the component's
  // own export: with the prop set, more of the root component's instances get that value.
  it.each(generated.map((entry) => [entry.name, entry.controls] as const))(
    "the %s default example passes its generated props to its root component",
    async (name, controls) => {
      const root = pascal(name);
      const seen: Record<string, unknown>[] = [];
      vi.resetModules();
      vi.doMock(path.join(uiSrc, name, "index.ts"), async (importOriginal) => {
        const actual = await importOriginal<Record<string, unknown>>();
        const Root = actual[root] as ComponentType<Record<string, unknown>>;
        const Recorded = (props: Record<string, unknown>) => {
          seen.push(props);
          return createElement(Root, props);
        };
        return { ...actual, [root]: Recorded };
      });
      const demo = (await import(path.join(uiSrc, name, `${name}.demo.tsx`))) as Record<
        string,
        ComponentType<Record<string, unknown>>
      >;
      const Demo = demo[`${root}Demo`];
      if (!Demo) throw new Error(`${name}.demo.tsx exports no ${root}Demo`);
      const instances = (preview: Record<string, unknown>) => {
        seen.length = 0;
        renderToStaticMarkup(createElement(Demo, preview));
        return [...seen];
      };
      const written = instances({});
      for (const control of controls) {
        const value = otherValue(control);
        const label = `${name}: ${control.prop}={${String(value)}}`;
        const set = instances({ [control.prop]: value });
        const changed = set.flatMap((props, index) =>
          props[control.prop] === value && written[index]?.[control.prop] !== value ? [index] : [],
        );
        expect(changed.length, label).toBeGreaterThan(0);
        // The root component starts at the documented default, as the control does.
        for (const index of changed) {
          expect([undefined, control.default], label).toContain(written[index]?.[control.prop]);
        }
      }
      vi.doUnmock(path.join(uiSrc, name, "index.ts"));
    },
    30_000,
  );
});
