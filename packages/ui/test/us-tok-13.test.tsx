import { primitiveNames } from "@internal/testing";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "../src/button";
import { buttonStyles } from "../src/button/styles";
import { cardStyles } from "../src/card/styles";
import { colorPickerStyles } from "../src/color-picker/styles";
import { comboboxStyles } from "../src/combobox/styles";
import { dialogStyles } from "../src/dialog/styles";
import { Input } from "../src/input";
import { inputStyles } from "../src/input/styles";
import { inputGroupStyles } from "../src/input-group/styles";
import { numberFieldStyles } from "../src/number-field/styles";
import { phoneInputStyles } from "../src/phone-input/styles";
import { popoverStyles } from "../src/popover/styles";
import { PrimitivesProvider } from "../src/primitives";
import { selectStyles } from "../src/select/styles";
import { tabsStyles } from "../src/tabs/styles";
import { tagsInputStyles } from "../src/tags-input/styles";
import { textareaStyles } from "../src/textarea/styles";
import { timePickerStyles } from "../src/time-picker/styles";
import { timeZoneSelectStyles } from "../src/time-zone-select/styles";
import {
  fieldFocus,
  fieldFocusWithin,
  fieldSurface,
  focusRingLayered,
  overlaySurface,
} from "../system/control";

type Styles = (props?: Record<string, unknown>) => unknown;

/** Every class string a style gives, one per slot (or the one string a slotless style gives). */
function slotClasses(styles: Styles, props: Record<string, unknown> = {}): string[] {
  const result = styles(props);
  if (typeof result === "string") return [result];
  return Object.values(result as Record<string, (p?: object) => string>).map((slot) => slot());
}

const classesOf = (value: string) => value.split(/\s+/).filter(Boolean);
const hasAll = (classes: string, wanted: string) =>
  classesOf(wanted).every((name) => classesOf(classes).includes(name));

/** The eleven fields that take their surface from the shared field style. */
const fields: Record<string, Styles> = {
  Input: inputStyles as Styles,
  Textarea: textareaStyles as Styles,
  "Select trigger": selectStyles as Styles,
  Combobox: comboboxStyles as Styles,
  "Number field": numberFieldStyles as Styles,
  "Time picker": timePickerStyles as Styles,
  "Tags input": tagsInputStyles as Styles,
  "Phone input": phoneInputStyles as Styles,
  "Input group": inputGroupStyles as Styles,
  "Time-zone select": timeZoneSelectStyles as Styles,
  "Color picker": colorPickerStyles as Styles,
};

describe("US-TOK-13 borders, depth and surfaces come from component tokens", () => {
  describe("the shared field style", () => {
    it.each(Object.keys(fields))("%s takes its surface from the --field-* tokens", (name) => {
      const slots = slotClasses(fields[name] as Styles);
      const field = slots.find((classes) => hasAll(classes, fieldSurface));
      expect(field, `${name} has a slot with the whole field surface`).toBeDefined();
      for (const token of [
        "--field-radius",
        "--field-border-width",
        "--field-border-color",
        "--field-bg",
        "--field-shadow",
      ]) {
        expect(field).toContain(`var(${token},`);
      }
    });

    it.each(Object.keys(fields))(
      "%s shows a bottom line with --field-border-width 0 0 1px 0 and an inset focus halo",
      (name) => {
        const slots = slotClasses(fields[name] as Styles);
        const field = slots.find((classes) => hasAll(classes, fieldSurface)) as string;
        // The whole edge is one border-width read, so a four-part value draws only the bottom
        // line; no fixed width on any side wins over it.
        expect(field).toContain(
          "border-[length:var(--field-border-width,var(--border-width-control,1px))]",
        );
        expect(field).not.toMatch(/(^|\s)border-[trblxyse]?-?\d/);
        expect(field).not.toMatch(/(^|\s)border(\s|$)/);
        // Focus draws --field-focus-halo in the ring slot, so `inset 0 -2px 0 0 var(--ring)` is
        // a thicker bottom line, never a box. The slot with the halo is the field or the slot
        // inside it that takes focus.
        const all = slots.join(" ");
        expect(all).toContain("[--tw-ring-shadow:var(--field-focus-halo,var(--focus-halo))]");
        expect(all).not.toMatch(/(^|\s)(focus|focus-within|focus-visible):shadow-focus-halo/);
      },
    );

    it("keeps the field focus and invalid halos in the ring slot, so --field-shadow still shows", () => {
      for (const helper of [fieldFocus, fieldFocusWithin]) {
        expect(helper).toContain("[--tw-ring-shadow:var(--field-focus-halo,var(--focus-halo))]");
        expect(helper).not.toMatch(/:shadow-/);
      }
      expect(fieldSurface).toContain("shadow-[shadow:var(--field-shadow,0_0_#0000)]");
    });

    it("gives no field a look variant", () => {
      for (const styles of Object.values(fields)) {
        const variants = (styles as unknown as { variants?: Record<string, unknown> }).variants;
        expect(Object.keys(variants ?? {})).not.toContain("look");
      }
      expect(Object.keys(buttonStyles.variants ?? {})).not.toContain("look");
    });
  });

  describe.each(primitiveNames)(
    "a 2 px control border from --border-width-control (%s)",
    (primitive) => {
      it("reaches the outline Button, the Input and the Select trigger", () => {
        render(
          <PrimitivesProvider value={primitive}>
            <Button variant="outline">Export</Button>
            <Input aria-label="Email" />
          </PrimitivesProvider>,
        );
        const width = "var(--border-width-control,1px)";
        expect(screen.getByRole("button", { name: "Export" }).className).toContain(
          `border-[length:var(--button-border-width,${width})]`,
        );
        expect(screen.getByRole("textbox", { name: "Email" }).className).toContain(
          `border-[length:var(--field-border-width,${width})]`,
        );
        expect(selectStyles().trigger()).toContain(
          `border-[length:var(--field-border-width,${width})]`,
        );
      });
    },
  );

  describe("depth", () => {
    it("joins the button's shadow and its focus ring in one box-shadow list", () => {
      for (const variant of ["default", "secondary", "outline", "destructive"] as const) {
        const classes = buttonStyles({ variant });
        // The shadow sits in the shadow slot, read from --button-shadow (none by default)...
        expect(classes).toContain(
          "shadow-[shadow:var(--button-current-shadow,var(--button-shadow,0_0_#0000))]",
        );
        // ...and the focus ring in the ring slot, so focus adds to the shadow, not replaces it.
        expect(hasAll(classes, focusRingLayered)).toBe(true);
        expect(classes).not.toMatch(/focus-visible:shadow-/);
      }
    });

    it("swaps in --button-press-shadow and moves by --button-press-x and -y while pressed", () => {
      const classes = buttonStyles();
      expect(classes).toContain("active:[--button-current-shadow:var(--button-press-shadow)]");
      expect(classes).toContain(
        "active:[transform:translate(var(--button-press-x,0px),var(--button-press-y))]",
      );
    });

    it("reads card, overlay, dialog and tabs depth from their tokens", () => {
      const card = slotClasses(cardStyles as Styles).join(" ");
      expect(card).toContain("shadow-[shadow:var(--card-shadow,0_0_#0000)]");
      expect(card).toContain("backdrop-filter-[var(--card-filter,none)]");
      expect(overlaySurface).toContain(
        "shadow-[shadow:var(--overlay-shadow,var(--shadow-overlay))]",
      );
      expect(overlaySurface).toContain("backdrop-filter-[var(--overlay-filter,none)]");
      expect(slotClasses(popoverStyles as Styles).some((s) => hasAll(s, overlaySurface))).toBe(
        true,
      );
      expect(slotClasses(dialogStyles as Styles, { size: "md" }).join(" ")).toContain(
        "var(--dialog-radius,var(--overlay-radius,var(--radius-overlay)))",
      );
      expect(slotClasses(tabsStyles as Styles, { variant: "pill" }).join(" ")).toContain(
        "shadow-[shadow:var(--tabs-selected-shadow,var(--shadow-segment))]",
      );
    });
  });

  describe("the state layer on the solid Button", () => {
    it("lays the text colour over the fill at --state-hover-opacity and --state-press-opacity", () => {
      const classes = buttonStyles({ variant: "default" });
      expect(classes).toContain("before:bg-current");
      expect(classes).toContain("before:opacity-0");
      expect(classes).toContain("hover:before:opacity-[var(--state-hover-opacity,0)]");
      expect(classes).toContain("active:before:opacity-[var(--state-press-opacity,0)]");
    });

    it("shows an 8% layer on hover and a 10% layer while pressed when a look sets them", () => {
      render(
        <div style={{ "--state-hover-opacity": "0.08", "--state-press-opacity": "0.1" } as never}>
          <Button>Save</Button>
        </div>,
      );
      const button = screen.getByRole("button", { name: "Save" });
      const container = button.parentElement as HTMLElement;
      expect(container.style.getPropertyValue("--state-hover-opacity")).toBe("0.08");
      expect(container.style.getPropertyValue("--state-press-opacity")).toBe("0.1");
      // The layer reads both tokens, so the values on the container reach it.
      expect(button.className).toMatch(/hover:before:opacity-\[var\(--state-hover-opacity,0\)\]/);
      expect(button.className).toMatch(/active:before:opacity-\[var\(--state-press-opacity,0\)\]/);
    });

    it("draws no layer on the link button, and leaves ::after free for the touch area", () => {
      expect(buttonStyles({ variant: "link" })).toContain("before:hidden");
      expect(buttonStyles()).not.toMatch(/(^|\s)[\w-]*:?after:/);
    });
  });
});
