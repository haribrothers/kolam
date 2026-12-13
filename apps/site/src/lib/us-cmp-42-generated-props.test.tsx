// @vitest-environment node
import { fileURLToPath } from "node:url";
import { readComponentDocs } from "@internal/registry-build/component-docs";
import { exampleControls } from "@internal/ui/controls";
import { playgrounds } from "@internal/ui/playgrounds";
import { describe, expect, it } from "vitest";
import {
  captionText,
  changedProps,
  playgroundControls,
  singleValues,
  tunedExample,
} from "./components/example-props";
import {
  generatedControls,
  generatedExampleControls,
  skippedFor,
} from "./components/generated-controls";
import { previewUrl } from "./components/preview-settings";

const uiSrc = fileURLToPath(new URL("../../../../packages/ui/src/", import.meta.url));
const docs = (await readComponentDocs(uiSrc)).filter((doc) => !doc.family);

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
    expect(singleValues(tuned, controls, {})).toEqual({
      labelPlacement: "above",
      required: false,
      description: true,
      error: false,
    });
    expect(
      singleValues(tuned, controls, { "p.size": "sm", "p.labelPlacement": "floating" }),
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

  // The Style tab shows the example as written: props reach only the single instance.
  it("writes props on the preview route only for the single instance, never for an example", () => {
    expect(previewUrl("button", { props: { variant: "outline" } })).toBe("/preview/button");
    expect(previewUrl("button", { view: "single", props: { variant: "outline" } })).toBe(
      "/preview/button?view=single&p.variant=outline",
    );
  });
});
