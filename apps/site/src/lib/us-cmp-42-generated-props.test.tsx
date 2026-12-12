// @vitest-environment node
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readComponentDocs } from "@internal/registry-build/component-docs";
import { exampleControls } from "@internal/ui/controls";
import type { DemoControl } from "@internal/ui/system/demo-controls";
import { type ComponentType, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { captionText, changedProps, playgroundControls } from "./components/example-props";
import {
  generatedControls,
  generatedExampleControls,
  skippedFor,
} from "./components/generated-controls";

const uiSrc = fileURLToPath(new URL("../../../../packages/ui/src/", import.meta.url));
const docs = (await readComponentDocs(uiSrc)).filter((doc) => !doc.family);
const pascal = (name: string) =>
  name.replace(/(^|-)([a-z0-9])/g, (_, __: string, c: string) => c.toUpperCase());

/** The components whose default example gets generated controls: it declares none of its own. */
const generated = docs.flatMap((doc) => {
  if (exampleControls[doc.name]?.default) return [];
  const controls = generatedExampleControls(doc.name, doc.props);
  return controls ? [{ name: doc.name, controls: controls.controls }] : [];
});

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
    expect(controls.map((control) => control.label)).toEqual(["Variant", "Size", "Loading"]);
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
    expect(controls.map((control) => control.prop)).toEqual(["tone", "flat"]);
  });

  it("leaves the Props group out where no prop can be set", () => {
    const kbd = docs.find((doc) => doc.name === "kbd");
    expect(generatedExampleControls("kbd", kbd?.props ?? [])).toBeUndefined();
  });

  it("keeps a hand-written example's controls: Field declares its own", () => {
    expect(exampleControls.field?.default).toBeDefined();
    expect(generated.some((entry) => entry.name === "field")).toBe(false);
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
