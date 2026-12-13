import { exampleControls } from "@internal/ui/controls";
import { describe, expect, it } from "vitest";
import { exampleFromUrl, urlWithExample } from "../components/components-docs/examples";
import {
  captionText,
  changedProps,
  playgroundControls,
  propsFromSearch,
} from "./components/example-props";
import { readPreviewState } from "./components/preview-messages";
import { parsePreviewSettings, previewUrl } from "./components/preview-settings";

const field = exampleControls.field?.default ?? { controls: [], caption: "" };
const { controls } = field;
const fieldControls = playgroundControls(controls);

describe("US-CMP-42 Preview a component in any theme, mode, look and device", () => {
  it("stores the look with theme, mode and primitives, reading an unknown or missing look as Flat", () => {
    expect(parsePreviewSettings('{"look":"brutal","mode":"dark"}')).toEqual({
      theme: "kolam",
      mode: "dark",
      primitives: "base-ui",
      look: "brutal",
      rail: "open",
      device: "desktop",
      zoom: "fit",
      railTab: "style",
    });
    expect(parsePreviewSettings('{"look":"neon"}').look).toBe("flat");
    expect(parsePreviewSettings("{}").look).toBe("flat");
    expect(parsePreviewSettings(null).look).toBe("flat");
  });

  it("stores whether the rail is folded, reading anything else as open", () => {
    expect(parsePreviewSettings('{"rail":"closed"}').rail).toBe("closed");
    expect(parsePreviewSettings('{"rail":"shut"}').rail).toBe("open");
    expect(parsePreviewSettings("{}").rail).toBe("open");
  });

  it("stores the device, the zoom and the open rail tab, reading anything else as the default (D-211)", () => {
    expect(parsePreviewSettings('{"device":"phone","zoom":"100","railTab":"props"}')).toMatchObject(
      { device: "phone", zoom: "100", railTab: "props" },
    );
    expect(parsePreviewSettings('{"device":"tablet"}').device).toBe("tablet");
    expect(parsePreviewSettings('{"device":"watch","zoom":"50","railTab":"code"}')).toMatchObject({
      device: "desktop",
      zoom: "fit",
      railTab: "style",
    });
  });

  it("names the example with ?example=, reads older #example- links, and leaves Default out", () => {
    const slugs = ["default", "with-a-form", "all-variants"];
    const page = "https://kolamui.com/docs/components/dialog";
    expect(exampleFromUrl(new URL(`${page}?example=with-a-form`), slugs)).toBe("with-a-form");
    expect(exampleFromUrl(new URL(`${page}#example-all-variants`), slugs)).toBe("all-variants");
    expect(exampleFromUrl(new URL(`${page}?example=missing`), slugs)).toBeUndefined();
    expect(urlWithExample(new URL(page), "with-a-form", "default")).toBe(
      "/docs/components/dialog?example=with-a-form",
    );
    expect(urlWithExample(new URL(`${page}?example=with-a-form#props`), "default", "default")).toBe(
      "/docs/components/dialog#props",
    );
    expect(urlWithExample(new URL(`${page}#example-with-a-form`), "with-a-form", "default")).toBe(
      "/docs/components/dialog?example=with-a-form",
    );
  });

  it("puts the look, the view and the single instance's props on the preview route, leaving Flat out", () => {
    expect(previewUrl("field", { look: "flat" })).toBe("/preview/field");
    expect(previewUrl("field", { look: "glass", mode: "dark" })).toBe(
      "/preview/field?mode=dark&look=glass",
    );
    expect(
      previewUrl("field", {
        view: "single",
        props: { labelPlacement: "floating", required: true },
      }),
    ).toBe("/preview/field?view=single&p.labelPlacement=floating&p.required=true");
    // The example as written takes no props.
    expect(previewUrl("field", { view: "example", props: { required: true } })).toBe(
      "/preview/field",
    );
  });

  it("checks a preview-state message as the query is checked, and drops anything else (D-211)", () => {
    const themes = ["kolam", "turmeric"];
    const message = {
      type: "kolam:preview-state",
      v: 1,
      seq: 3,
      theme: "turmeric",
      mode: "dark",
      look: "brutal",
      view: "single",
      props: { variant: "outline", loading: true, value: 30 },
    };
    expect(readPreviewState(message, themes)).toEqual({
      seq: 3,
      theme: "turmeric",
      mode: "dark",
      look: "brutal",
      view: "single",
      props: { variant: "outline", loading: true, value: 30 },
    });
    expect(readPreviewState({ ...message, theme: "evil" }, themes)).toBeUndefined();
    expect(readPreviewState({ ...message, mode: "dim" }, themes)).toBeUndefined();
    expect(readPreviewState({ ...message, look: "neon" }, themes)).toBeUndefined();
    expect(readPreviewState({ ...message, view: "states" }, themes)).toBeUndefined();
    expect(readPreviewState({ ...message, v: 2 }, themes)).toBeUndefined();
    expect(readPreviewState({ ...message, type: "other" }, themes)).toBeUndefined();
    expect(readPreviewState({ ...message, seq: -1 }, themes)).toBeUndefined();
    expect(readPreviewState("kolam:preview-state", themes)).toBeUndefined();
    // Odd prop names and values are left out; the frame checks the rest against its controls.
    const odd = readPreviewState(
      {
        ...message,
        props: { __proto__x: "a", "on-click": "b", nested: { a: 1 }, long: "x".repeat(500) },
      },
      themes,
    );
    expect(odd?.props).toEqual({});
  });

  it("declares Label (Above, Floating, Side), Required, Description and Error on the Field example", () => {
    expect(fieldControls.map((control) => control.label)).toEqual([
      "Label",
      "Required",
      "Description",
      "Error",
    ]);
    const label = fieldControls[0];
    expect(label?.control).toBe("select");
    if (label?.control === "select") {
      expect(label.options.map((option) => option.label)).toEqual(["Above", "Floating", "Side"]);
    }
  });

  it("sends only the props changed from the example's defaults", () => {
    expect(changedProps(fieldControls, {})).toEqual({});
    expect(
      changedProps(fieldControls, {
        labelPlacement: "floating",
        required: true,
        description: true,
        error: false,
      }),
    ).toEqual({ labelPlacement: "floating", required: true });
    expect(changedProps(fieldControls, { description: false })).toEqual({ description: false });
  });

  it("reads declared p.<prop> values on the preview route and ignores the rest", () => {
    expect(
      propsFromSearch(fieldControls, {
        "p.labelPlacement": "floating",
        "p.required": "true",
        "p.unknown": "1",
        theme: "turmeric",
      }),
    ).toEqual({ labelPlacement: "floating", required: true, description: true, error: false });
    // A value its control doesn't take keeps the default.
    expect(
      propsFromSearch(fieldControls, { "p.labelPlacement": "inside", "p.required": "maybe" }),
    ).toEqual({ labelPlacement: "above", required: false, description: true, error: false });
  });

  it("writes the example's root element with its set props, as the caption under the stage", () => {
    expect(captionText(field, {})).toBe('<Field label="Email" description="…">');
    expect(
      captionText(field, { labelPlacement: "floating", required: true, description: false }),
    ).toBe('<Field label="Email" labelPlacement="floating" required>');
    expect(captionText(field, { error: true })).toBe(
      '<Field label="Email" description="…" error="…">',
    );
  });
});
